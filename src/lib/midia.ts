// Sticker e video: posicao, desenho e conversao para o formato da placa.
import { novoIdDeMidia, TELA, type Cena, type Midia } from './cena'
import { fazerJpeg, montarVideo } from './video'

// Cor reservada para "transparente" no sticker da placa (RGB565).
const COR_TRANSPARENTE = 0xf81f

// Posicao inicial: sticker inteiro na tela com folga; video preenchendo tudo.
export function posicaoInicial(midia: Midia): Partial<Cena> {
  const q = midia.quadros[0]
  const proporcao = q.height / q.width
  const altura =
    midia.tipo === 'imagem'
      ? Math.min(TELA.altura, TELA.largura * proporcao) * 0.8
      : Math.max(TELA.altura, TELA.largura * proporcao)
  return { midiaX: TELA.largura / 2, midiaY: TELA.altura / 2, midiaAltura: altura, midiaGiro: 0 }
}

// Move, redimensiona e gira. O centro nunca sai da tela.
export function mexer(
  cena: Cena,
  { dx = 0, dy = 0, escala = 1, giro = 0 }: { dx?: number; dy?: number; escala?: number; giro?: number },
): Partial<Cena> {
  const limitar = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)
  return {
    midiaX: limitar(cena.midiaX + dx, 0, TELA.largura),
    midiaY: limitar(cena.midiaY + dy, 0, TELA.altura),
    midiaAltura: limitar(cena.midiaAltura * escala, 8, 600),
    midiaGiro: cena.midiaGiro + giro,
  }
}

// Desenha um quadro no lugar, tamanho e giro escolhidos.
export function pintarMidia(ctx: CanvasRenderingContext2D, cena: Cena, quadro: ImageBitmap) {
  const altura = cena.midiaAltura
  const largura = (altura * quadro.width) / quadro.height
  ctx.save()
  ctx.translate(cena.midiaX, cena.midiaY)
  ctx.rotate(cena.midiaGiro)
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(quadro, -largura / 2, -altura / 2, largura, altura)
  ctx.restore()
}

export function quadroNoTempo(midia: Midia, ms: number): ImageBitmap {
  return midia.quadros[Math.floor(ms / midia.msPorQuadro) % midia.quadros.length]
}

export interface Caixa {
  x: number
  y: number
  w: number
  h: number
  inteira: boolean // a midia cabe toda na tela (sem corte)
}

// Parte da tela ocupada pela midia (depois de girar), em pixels inteiros.
export function caixaDaMidia(cena: Cena): Caixa | null {
  const q = cena.midia?.quadros[0]
  if (!q) return null
  const a = cena.midiaAltura
  const l = (a * q.width) / q.height
  const c = Math.abs(Math.cos(cena.midiaGiro))
  const s = Math.abs(Math.sin(cena.midiaGiro))
  const caixaL = l * c + a * s
  const caixaA = l * s + a * c
  const x0 = Math.floor(cena.midiaX - caixaL / 2)
  const y0 = Math.floor(cena.midiaY - caixaA / 2)
  const x1 = Math.ceil(cena.midiaX + caixaL / 2)
  const y1 = Math.ceil(cena.midiaY + caixaA / 2)
  const x = Math.max(x0, 0)
  const y = Math.max(y0, 0)
  const w = Math.min(x1, TELA.largura) - x
  const h = Math.min(y1, TELA.altura) - y
  if (w < 1 || h < 1) return null
  return { x, y, w, h, inteira: x0 >= 0 && y0 >= 0 && x1 <= TELA.largura && y1 <= TELA.altura }
}

// Identificam o que a placa ja recebeu: se nada mudar, nao reenvia.
export function chaveDoSticker(cena: Cena): string {
  const caixa = caixaDaMidia(cena)
  const posicao = !caixa || caixa.inteira ? '' : `${cena.midiaX.toFixed(1)},${cena.midiaY.toFixed(1)}`
  return `${cena.midia?.id}|${cena.midiaAltura.toFixed(1)}|${cena.midiaGiro.toFixed(3)}|${posicao}`
}

export function chaveDoVideo(cena: Cena): string {
  return (
    `${cena.midia?.id}|${cena.midiaX.toFixed(1)}|${cena.midiaY.toFixed(1)}|` +
    `${cena.midiaAltura.toFixed(1)}|${cena.midiaGiro.toFixed(3)}|${cena.corFundo}`
  )
}

function novoCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('canvas indisponível')
  return { canvas, ctx }
}

// Sticker no formato da placa: largura e altura (2 bytes cada) e um numero
// de 16 bits por ponto; os pontos transparentes viram COR_TRANSPARENTE.
export function stickerParaPlaca(cena: Cena): Uint8Array | null {
  const caixa = caixaDaMidia(cena)
  const quadro = cena.midia?.quadros[0]
  if (!caixa || !quadro) return null

  const { ctx } = novoCanvas(caixa.w, caixa.h)
  ctx.translate(-caixa.x, -caixa.y)
  pintarMidia(ctx, cena, quadro)
  const rgba = ctx.getImageData(0, 0, caixa.w, caixa.h).data

  const total = caixa.w * caixa.h
  const saida = new Uint8Array(4 + total * 2)
  const dados = new DataView(saida.buffer)
  dados.setUint16(0, caixa.w, true)
  dados.setUint16(2, caixa.h, true)
  for (let i = 0; i < total; i++) {
    const r = rgba[i * 4]
    const g = rgba[i * 4 + 1]
    const b = rgba[i * 4 + 2]
    const a = rgba[i * 4 + 3]
    let cor = COR_TRANSPARENTE
    if (a >= 128) {
      cor = ((r & 0xf8) << 8) | ((g & 0xfc) << 3) | (b >> 3)
      if (cor === COR_TRANSPARENTE) cor = 0xf81e
    }
    dados.setUint16(4 + i * 2, cor, true)
  }
  return saida
}

// Video no formato da placa: cada quadro ja posicionado, do tamanho da parte
// que aparece (as sobras do giro ficam com a cor de fundo).
export async function videoParaPlaca(
  cena: Cena,
  aoProgresso?: (fracao: number) => void,
): Promise<Uint8Array | null> {
  const caixa = caixaDaMidia(cena)
  const midia = cena.midia
  if (!caixa || !midia) return null
  // A placa desenha a foto em blocos de 16 pontos
  const w = Math.ceil(caixa.w / 16) * 16
  const h = Math.ceil(caixa.h / 16) * 16
  const { canvas, ctx } = novoCanvas(w, h)

  const fotos: Uint8Array[] = []
  for (const [i, quadro] of midia.quadros.entries()) {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = cena.corFundo
    ctx.fillRect(0, 0, w, h)
    ctx.translate(-caixa.x, -caixa.y)
    pintarMidia(ctx, cena, quadro)
    fotos.push(await fazerJpeg(canvas))
    aoProgresso?.((i + 1) / midia.quadros.length)
  }
  return montarVideo(fotos, midia.msPorQuadro)
}

// Abre uma imagem escolhida na galeria.
export async function carregarImagem(arquivo: Blob): Promise<Midia> {
  const quadro = await createImageBitmap(arquivo)
  return { id: novoIdDeMidia(), tipo: 'imagem', quadros: [quadro], arquivos: [arquivo], msPorQuadro: 1000 }
}
