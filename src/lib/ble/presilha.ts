// Conexao com a presilha pelo Web Bluetooth.
// Funciona no Chrome (Android e computador) e, no iPhone, no app Bluefy.
import { crc32 } from './crc32'
import { montarPacotes, NOME_DA_PLACA, PEDACO, RESULTADO, TIPO, UUID } from './protocolo'

// Erro com mensagem pronta para mostrar na tela.
export class ErroPresilha extends Error {}

export type AoProgresso = (fracao: number) => void

export function temBluetooth(): boolean {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator
}

const esperarMs = (ms: number) => new Promise((r) => setTimeout(r, ms))

export class Presilha {
  private aparelho: BluetoothDevice | null = null
  private canal: BluetoothRemoteGATTCharacteristic | null = null
  private canalBateria: BluetoothRemoteGATTCharacteristic | null = null
  private canalResultado: BluetoothRemoteGATTCharacteristic | null = null
  // Sticker ou video que a placa ja tem (ela guarda so um dos dois)
  private ultimaMidia: string | null = null
  // Comeca tentando o envio rapido; se o celular nao aguentar, usa o seguro
  private rapidoFunciona = true

  // Avisado quando a conexao cai.
  private readonly aoDesconectar: () => void

  constructor(aoDesconectar: () => void) {
    this.aoDesconectar = aoDesconectar
  }

  get conectada(): boolean {
    return Boolean(this.aparelho?.gatt?.connected && this.canal)
  }

  get jaEscolhida(): boolean {
    return this.aparelho !== null
  }

  // Abre a lista do navegador para escolher a presilha e conecta.
  // Precisa ser chamado a partir de um toque (regra do navegador).
  async escolherEConectar(): Promise<void> {
    if (!temBluetooth()) {
      throw new ErroPresilha('Este navegador não tem Bluetooth. No iPhone, use o Bluefy.')
    }
    let aparelho: BluetoothDevice
    try {
      aparelho = await navigator.bluetooth.requestDevice({
        filters: [{ services: [UUID.servico] }, { name: NOME_DA_PLACA }],
        optionalServices: [UUID.servico],
      })
    } catch {
      throw new ErroPresilha('Nenhuma presilha escolhida.')
    }
    this.aparelho = aparelho
    aparelho.addEventListener('gattserverdisconnected', () => {
      this.canal = null
      this.canalBateria = null
      this.canalResultado = null
      this.ultimaMidia = null
      this.aoDesconectar()
    })
    await this.reconectar()
  }

  // Volta a conectar na presilha ja escolhida (sem abrir a lista de novo).
  async reconectar(): Promise<void> {
    const gatt = this.aparelho?.gatt
    if (!gatt) throw new ErroPresilha('Toque em CONECTAR primeiro.')
    try {
      const servidor = await gatt.connect()
      const servico = await servidor.getPrimaryService(UUID.servico)
      this.canal = await servico.getCharacteristic(UUID.canal)
      this.canalBateria = await servico.getCharacteristic(UUID.bateria).catch(() => null)
      this.canalResultado = await servico.getCharacteristic(UUID.resultado).catch(() => null)
    } catch {
      this.canal = null
      throw new ErroPresilha('Não consegui conectar. A presilha está ligada e perto?')
    }
  }

  desconectar(): void {
    this.aparelho?.gatt?.disconnect()
  }

  async lerBateria(): Promise<number | null> {
    if (!this.conectada || !this.canalBateria) return null
    try {
      const valor = await this.canalBateria.readValue()
      return valor.getUint8(0)
    } catch {
      return null
    }
  }

  async enviarCena(cena: object): Promise<void> {
    const dados = new TextEncoder().encode(JSON.stringify(cena))
    await this.enviarPacotes(montarPacotes(TIPO.cena, dados, PEDACO.seguro), false)
  }

  async enviarSticker(dados: Uint8Array, chave: string, aoProgresso?: AoProgresso) {
    const marca = `img|${chave}`
    if (marca === this.ultimaMidia && this.conectada) return
    this.ultimaMidia = null
    await this.enviarPacotes(montarPacotes(TIPO.sticker, dados, PEDACO.seguro), false, aoProgresso)
    this.ultimaMidia = marca
  }

  // Envia o video. A placa confere se chegou inteiro e responde.
  async enviarVideo(dados: Uint8Array, chave: string, aoProgresso?: AoProgresso) {
    const marca = `vid|${chave}`
    if (marca === this.ultimaMidia && this.conectada) return
    this.ultimaMidia = null
    if (!this.conectada) await this.reconectar()
    if (!this.canalResultado) {
      throw new ErroPresilha('A presilha está com um programa antigo. Regrave a placa.')
    }

    const conferencia = crc32(dados)
    let resposta: number | null = null
    if (this.rapidoFunciona) {
      try {
        await this.enviarPacotes(montarPacotes(TIPO.video, dados, PEDACO.rapido, conferencia), true, aoProgresso)
        resposta = await this.lerResultado()
      } catch {
        resposta = null
      }
      if (resposta !== RESULTADO.ok && resposta !== RESULTADO.semEspaco) {
        this.rapidoFunciona = false // tenta de novo do jeito seguro
        resposta = null
      }
    }
    if (resposta === null) {
      await this.enviarPacotes(montarPacotes(TIPO.video, dados, PEDACO.seguro, conferencia), false, aoProgresso)
      resposta = await this.lerResultado()
    }

    if (resposta === RESULTADO.semEspaco) {
      throw new ErroPresilha('O vídeo não cabe na presilha. Deixe ele menor.')
    }
    if (resposta !== RESULTADO.ok) {
      throw new ErroPresilha('O vídeo chegou com defeito. Tente de novo.')
    }
    this.ultimaMidia = marca
  }

  // Resposta da placa ao ultimo envio (espera ela terminar de gravar).
  private async lerResultado(): Promise<number | null> {
    const canal = this.canalResultado
    if (!canal) return null
    for (let i = 0; i < 10; i++) {
      try {
        const valor = (await canal.readValue()).getUint8(0)
        if (valor !== RESULTADO.recebendo) return valor
      } catch {
        return null
      }
      await esperarMs(300)
    }
    return null
  }

  private async enviarPacotes(
    pacotes: Uint8Array<ArrayBuffer>[],
    rapido: boolean,
    aoProgresso?: AoProgresso,
  ): Promise<void> {
    if (!this.conectada) await this.reconectar()
    const canal = this.canal
    if (!canal) throw new ErroPresilha('A presilha não está conectada.')
    try {
      for (const [i, pacote] of pacotes.entries()) {
        // Comeco e fim sempre com confirmacao; os dados podem ir no modo rapido
        const dado = i > 0 && i < pacotes.length - 1
        if (rapido && dado) await canal.writeValueWithoutResponse(pacote)
        else await canal.writeValueWithResponse(pacote)
        if (aoProgresso && i % 8 === 0) aoProgresso(i / pacotes.length)
      }
      aoProgresso?.(1)
    } catch (erro) {
      if (rapido) throw erro // quem chamou tenta do jeito seguro
      throw new ErroPresilha('A conexão caiu no meio do envio. Tente de novo.')
    }
  }
}
