// Protocolo Bluetooth da presilha (o mesmo do firmware e do app Android).

export const UUID = {
  servico: '7c1a0001-5e3b-4f6a-9d2c-1b8e4a6f0c11',
  canal: '7c1a0002-5e3b-4f6a-9d2c-1b8e4a6f0c11', // recebe os envios
  bateria: '7c1a0004-5e3b-4f6a-9d2c-1b8e4a6f0c11', // carga de 0 a 100
} as const

export const NOME_DA_PLACA = 'Presilha'

export const TIPO = { cena: 1, sticker: 2, video: 3 } as const

// Bytes de dados por pacote. A placa aceita pacotes maiores que o MTU
// (o navegador divide e ela junta), entao nao depende do celular.
const PEDACO = 180

// Um envio vira uma lista de pacotes:
//   'B' + tipo + tamanho (4 bytes)   comeco
//   'D' + dados                      um por pedaco
//   'E'                              fim
export function montarPacotes(tipo: number, dados: Uint8Array): Uint8Array<ArrayBuffer>[] {
  const n = dados.length
  const pacotes: Uint8Array<ArrayBuffer>[] = [
    new Uint8Array([0x42, tipo, n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >> 24) & 0xff]),
  ]
  for (let i = 0; i < n; i += PEDACO) {
    const parte = dados.subarray(i, Math.min(i + PEDACO, n))
    const pacote = new Uint8Array(parte.length + 1)
    pacote[0] = 0x44
    pacote.set(parte, 1)
    pacotes.push(pacote)
  }
  pacotes.push(new Uint8Array([0x45]))
  return pacotes
}
