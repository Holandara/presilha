// O que aparece na presilha: texto, cores, animacao e (opcional) um sticker
// ou um video. As regras aqui sao as mesmas do firmware e do app Android.

export const TELA = { largura: 240, altura: 135 } as const

// Tempos do piscar, em milissegundos
export const PISCA = { acesoMs: 500, apagadoMs: 300 } as const

export type Fonte = 'pixel' | 'normal'
export type Rolagem = 'none' | 'scroll_left' | 'scroll_right' | 'scroll_up' | 'scroll_down'
export type Piscar = 'none' | 'text' | 'bg' | 'all'

// Sticker (1 quadro) ou video (varios quadros). A placa guarda um ou outro.
export interface Midia {
  id: string // muda a cada midia nova (para saber se precisa reenviar)
  tipo: 'imagem' | 'video'
  quadros: ImageBitmap[] // para desenhar
  arquivos: Blob[] // para salvar no navegador
  msPorQuadro: number
}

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
  midia: Midia | null
  // Ajuste da midia: centro, altura (antes de girar) e giro em radianos
  midiaX: number
  midiaY: number
  midiaAltura: number
  midiaGiro: number
}

export function novoIdDeMidia(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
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
    midia: null,
    midiaX: TELA.largura / 2,
    midiaY: TELA.altura / 2,
    midiaAltura: 100,
    midiaGiro: 0,
  }
}

// Formato que a placa recebe por Bluetooth. [caixa] e a parte da midia que
// aparece na tela (calculada em midia.ts).
export function cenaParaPlaca(
  cena: Cena,
  virado: boolean,
  caixa: { x: number; y: number; w: number; h: number } | null,
) {
  const camadas: object[] = []
  if (cena.midia && caixa) {
    camadas.push(
      cena.midia.tipo === 'video'
        ? { type: 'video', x: caixa.x, y: caixa.y }
        : { type: 'image', x: caixa.x, y: caixa.y, w: caixa.w, h: caixa.h },
    )
  }
  camadas.push({
    type: 'text',
    value: cena.texto,
    size: cena.tamanho,
    color: cena.corTexto.toUpperCase(),
    font: cena.fonte,
  })
  return {
    v: 1,
    flip: virado,
    bg: cena.corFundo.toUpperCase(),
    layers: camadas,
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
export function nomeDaCena(cena: Pick<Cena, 'texto'>): string {
  const texto = cena.texto.trim()
  if (!texto) return 'SEM TEXTO'
  return texto.length > 14 ? `${texto.slice(0, 14)}...` : texto
}
