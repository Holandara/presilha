// O que aparece na presilha: texto, cores e animacao.
// As regras aqui sao as mesmas do firmware e do app Android.

export const TELA = { largura: 240, altura: 135 } as const

// Tempos do piscar, em milissegundos
export const PISCA = { acesoMs: 500, apagadoMs: 300 } as const

export type Fonte = 'pixel' | 'normal'
export type Rolagem = 'none' | 'scroll_left' | 'scroll_right' | 'scroll_up' | 'scroll_down'
export type Piscar = 'none' | 'text' | 'bg' | 'all'

export interface Cena {
  id: string | null // so tem id depois de salva
  texto: string
  fonte: Fonte
  tamanho: number // 1 a 6
  corTexto: string // #RRGGBB
  corFundo: string // #RRGGBB
  rolagem: Rolagem
  velocidade: number // pixels por segundo
  piscar: Piscar
}

export function cenaNova(): Cena {
  return {
    id: null,
    texto: 'OLÁ, EVENTO!',
    fonte: 'pixel',
    tamanho: 3,
    corTexto: '#FFFFFF',
    corFundo: '#29366F',
    rolagem: 'scroll_left',
    velocidade: 60,
    piscar: 'none',
  }
}

// Formato que a placa recebe por Bluetooth.
export function cenaParaPlaca(cena: Cena, virado: boolean) {
  return {
    v: 1,
    flip: virado,
    bg: cena.corFundo.toUpperCase(),
    layers: [
      {
        type: 'text',
        value: cena.texto,
        size: cena.tamanho,
        color: cena.corTexto.toUpperCase(),
        font: cena.fonte,
      },
    ],
    anim: {
      mode: cena.rolagem,
      speed: cena.velocidade,
      ...(cena.piscar !== 'none' && {
        blink: { target: cena.piscar, on_ms: PISCA.acesoMs, off_ms: PISCA.apagadoMs },
      }),
    },
  }
}

// Nome curto para a lista de cenas salvas.
export function nomeDaCena(cena: Cena): string {
  const texto = cena.texto.trim()
  if (!texto) return 'SEM TEXTO'
  return texto.length > 14 ? `${texto.slice(0, 14)}...` : texto
}
