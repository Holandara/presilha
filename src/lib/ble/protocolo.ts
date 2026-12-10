// Protocolo Bluetooth da presilha (o mesmo do firmware e do app Android).

export const UUID = {
  servico: '7c1a0001-5e3b-4f6a-9d2c-1b8e4a6f0c11',
  canal: '7c1a0002-5e3b-4f6a-9d2c-1b8e4a6f0c11', // recebe os envios
  bateria: '7c1a0004-5e3b-4f6a-9d2c-1b8e4a6f0c11', // carga de 0 a 100
  resultado: '7c1a0005-5e3b-4f6a-9d2c-1b8e4a6f0c11', // resposta ao ultimo envio
} as const

export const NOME_DA_PLACA = 'Presilha'

export const TIPO = { cena: 1, sticker: 2, video: 3 } as const

// Resposta da placa (canal "resultado")
export const RESULTADO = { ok: 1, defeito: 2, semEspaco: 3, recebendo: 4 } as const

// Pedacos por pacote:
// - com confirmacao: a placa aceita pacotes maiores que o MTU (o navegador
//   divide e ela junta), entao funciona em qualquer celular;
// - rapido (sem confirmacao): precisa caber no MTU que a placa pede (247).
export const PEDACO = { seguro: 180, rapido: 240 } as const

// Um envio vira uma lista de pacotes:
//   'B' + tipo + tamanho (4 bytes) [+ conferencia (4 bytes)]   comeco
//   'D' + dados                                                um por pedaco
//   'E'                                                        fim
export function montarPacotes(
  tipo: number,
  dados: Uint8Array,
  pedaco: number,
  conferencia?: number,
): Uint8Array<ArrayBuffer>[] {
  const n = dados.length
  const bytes = (v: number) => [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff]
  const comeco = [0x42, tipo, ...bytes(n), ...(conferencia === undefined ? [] : bytes(conferencia))]
  const pacotes: Uint8Array<ArrayBuffer>[] = [new Uint8Array(comeco)]
  for (let i = 0; i < n; i += pedaco) {
    const parte = dados.subarray(i, Math.min(i + pedaco, n))
    const pacote = new Uint8Array(parte.length + 1)
    pacote[0] = 0x44
    pacote.set(parte, 1)
    pacotes.push(pacote)
  }
  pacotes.push(new Uint8Array([0x45]))
  return pacotes
}
