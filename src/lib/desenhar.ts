// Desenha a cena num canvas 240x135, como a placa desenha:
// fundo, depois sticker ou video, depois o texto.
import { PISCA, TELA, type Cena } from './cena'
import { pintarMidia, quadroNoTempo } from './midia'

// Familias declaradas em styles/global.css
const FAMILIA = { pixel: 'PressStart2P', normal: 'Lato' } as const

export function fonteCss(cena: Cena): string {
  return cena.fonte === 'pixel'
    ? `${8 * cena.tamanho}px ${FAMILIA.pixel}`
    : `bold ${10 * cena.tamanho}px ${FAMILIA.normal}`
}

// Garante que as fontes carregaram antes de desenhar (senao a previa
// aparece com a fonte padrao do navegador por um instante).
export async function carregarFontes(): Promise<void> {
  await Promise.all([
    document.fonts.load(`16px ${FAMILIA.pixel}`),
    document.fonts.load(`bold 16px ${FAMILIA.normal}`),
  ])
}

export function desenharCena(ctx: CanvasRenderingContext2D, cena: Cena, ms: number) {
  const aceso = ms % (PISCA.acesoMs + PISCA.apagadoMs) < PISCA.acesoMs
  const apagaTudo = cena.piscar === 'all' && !aceso
  const apagaFundo = cena.piscar === 'bg' && !aceso
  const apagaTexto = cena.piscar === 'text' && !aceso

  ctx.fillStyle = apagaTudo || apagaFundo ? '#000000' : cena.corFundo
  ctx.fillRect(0, 0, TELA.largura, TELA.altura)

  if (cena.midia && !apagaTudo) pintarMidia(ctx, cena, quadroNoTempo(cena.midia, ms))

  if (apagaTudo || apagaTexto || !cena.texto) return

  ctx.font = fonteCss(cena)
  ctx.textBaseline = 'top'
  ctx.fillStyle = cena.corTexto

  const largura = ctx.measureText(cena.texto).width
  const altura = (cena.fonte === 'pixel' ? 8 : 10) * cena.tamanho
  const andou = (ms / 1000) * cena.velocidade

  let x = (TELA.largura - largura) / 2
  let y = (TELA.altura - altura) / 2
  switch (cena.rolagem) {
    case 'scroll_left':
      x = TELA.largura - (andou % (largura + TELA.largura))
      break
    case 'scroll_right':
      x = -largura + (andou % (largura + TELA.largura))
      break
    case 'scroll_up':
      y = TELA.altura - (andou % (altura + TELA.altura))
      break
    case 'scroll_down':
      y = -altura + (andou % (altura + TELA.altura))
      break
    case 'none':
      break
  }

  ctx.fillText(cena.texto, Math.round(x), Math.round(y))
}
