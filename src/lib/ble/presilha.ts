// Conexao com a presilha pelo Web Bluetooth.
// Funciona no Chrome (Android e computador) e, no iPhone, no app Bluefy.
import { montarPacotes, NOME_DA_PLACA, TIPO, UUID } from './protocolo'

// Erro com mensagem pronta para mostrar na tela.
export class ErroPresilha extends Error {}

export function temBluetooth(): boolean {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator
}

export class Presilha {
  private aparelho: BluetoothDevice | null = null
  private canal: BluetoothRemoteGATTCharacteristic | null = null
  private canalBateria: BluetoothRemoteGATTCharacteristic | null = null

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
    await this.enviar(TIPO.cena, dados)
  }

  private async enviar(tipo: number, dados: Uint8Array): Promise<void> {
    if (!this.conectada) await this.reconectar()
    const canal = this.canal
    if (!canal) throw new ErroPresilha('A presilha não está conectada.')
    try {
      for (const pacote of montarPacotes(tipo, dados)) {
        await canal.writeValueWithResponse(pacote)
      }
    } catch {
      throw new ErroPresilha('A conexão caiu no meio do envio. Tente de novo.')
    }
  }
}
