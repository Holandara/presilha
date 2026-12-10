// Video: tira os quadros no proprio navegador e monta o arquivo da placa.
import { novoIdDeMidia, type Midia } from './cena'

export const VIDEO = {
  msPorQuadro: 100, // 10 quadros por segundo
  duracaoMs: 5000, // usa os primeiros 5 segundos
  maiorLado: 360, // resolucao guardada no navegador
  maxBytes: 1_000_000, // o que cabe com folga na presilha
  maxBytesQuadro: 20_000, // a placa guarda um quadro por vez na memoria
} as const

function esperar(alvo: HTMLVideoElement, evento: string, limiteMs = 8000): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      limpar()
      reject(new Error(`sem ${evento}`))
    }, limiteMs)
    const ok = () => {
      limpar()
      resolve()
    }
    const erro = () => {
      limpar()
      reject(new Error('video invalido'))
    }
    const limpar = () => {
      window.clearTimeout(timer)
      alvo.removeEventListener(evento, ok)
      alvo.removeEventListener('error', erro)
    }
    alvo.addEventListener(evento, ok)
    alvo.addEventListener('error', erro)
  })
}

function paraBlob(canvas: HTMLCanvasElement, tipo: string, qualidade: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('sem imagem'))), tipo, qualidade)
  })
}

// JPEG de no maximo ~20 KB, baixando a qualidade se precisar.
export async function fazerJpeg(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  let qualidade = 0.7
  for (;;) {
    const blob = await paraBlob(canvas, 'image/jpeg', qualidade)
    if (blob.size <= VIDEO.maxBytesQuadro || qualidade <= 0.25) {
      return new Uint8Array(await blob.arrayBuffer())
    }
    qualidade -= 0.15
  }
}

// Le os primeiros segundos do video, quadro a quadro, sem cortar.
export async function carregarVideo(
  arquivo: Blob,
  aoProgresso?: (fracao: number) => void,
): Promise<Midia> {
  const url = URL.createObjectURL(arquivo)
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  try {
    const pronto = esperar(video, 'loadedmetadata')
    video.src = url
    video.load()
    await pronto
    // O iPhone so libera os quadros depois de tocar um pouquinho
    await video.play().catch(() => undefined)
    video.pause()

    const duracaoS = Number.isFinite(video.duration) ? video.duration : VIDEO.duracaoMs / 1000
    const total = Math.max(1, Math.floor(Math.min(duracaoS * 1000, VIDEO.duracaoMs) / VIDEO.msPorQuadro))
    const escala = Math.min(1, VIDEO.maiorLado / Math.max(video.videoWidth, video.videoHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(video.videoWidth * escala))
    canvas.height = Math.max(1, Math.round(video.videoHeight * escala))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas indisponível')

    const quadros: ImageBitmap[] = []
    const arquivos: Blob[] = []
    for (let i = 0; i < total; i++) {
      const pulou = esperar(video, 'seeked')
      video.currentTime = (i * VIDEO.msPorQuadro) / 1000 + 0.001
      await pulou
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      const blob = await paraBlob(canvas, 'image/jpeg', 0.85)
      arquivos.push(blob)
      quadros.push(await createImageBitmap(blob))
      aoProgresso?.((i + 1) / total)
    }
    return { id: novoIdDeMidia(), tipo: 'video', quadros, arquivos, msPorQuadro: VIDEO.msPorQuadro }
  } finally {
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}

// Arquivo da placa: "VID1", ms por quadro, total de quadros e cada quadro
// como tamanho (4 bytes) + JPEG.
export function montarVideo(quadros: Uint8Array[], msPorQuadro: number): Uint8Array {
  const total = quadros.reduce((soma, q) => soma + 4 + q.length, 8)
  const saida = new Uint8Array(total)
  const dados = new DataView(saida.buffer)
  saida.set([0x56, 0x49, 0x44, 0x31], 0) // "VID1"
  dados.setUint16(4, msPorQuadro, true)
  dados.setUint16(6, quadros.length, true)
  let pos = 8
  for (const q of quadros) {
    dados.setUint32(pos, q.length, true)
    saida.set(q, pos + 4)
    pos += 4 + q.length
  }
  return saida
}
