import { useEffect, useRef } from 'react'
import { TELA, type Cena } from '../lib/cena'
import { carregarFontes, desenharCena } from '../lib/desenhar'

export interface Gesto {
  dx: number // deslocamento, em pixels da placa
  dy: number
  escala: number // multiplica o tamanho
  giro: number // soma ao giro, em radianos
}

interface Props {
  cena: Cena
  aoMexer?: (gesto: Gesto) => void // so com sticker ou video
}

type Ponto = { x: number; y: number }

// Pre-visualizacao animada no tamanho da tela da placa (ampliada).
// Com sticker ou video: um dedo arrasta; dois dedos mudam tamanho e giram.
export function Previa({ cena, aoMexer }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const dedos = useRef(new Map<number, Ponto>())

  // A animacao le a cena mais recente sem reiniciar a cada mudanca
  const cenaAtual = useRef(cena)
  useEffect(() => {
    cenaAtual.current = cena
  }, [cena])

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    void carregarFontes()
    const inicio = performance.now()
    let quadro = 0
    const desenhar = (agora: number) => {
      desenharCena(ctx, cenaAtual.current, agora - inicio)
      quadro = requestAnimationFrame(desenhar)
    }
    quadro = requestAnimationFrame(desenhar)
    return () => cancelAnimationFrame(quadro)
  }, [])

  // Posicao do dedo em pixels da placa
  function ponto(e: React.PointerEvent): Ponto {
    const caixa = e.currentTarget.getBoundingClientRect()
    const escala = TELA.largura / caixa.width
    return { x: (e.clientX - caixa.left) * escala, y: (e.clientY - caixa.top) * escala }
  }

  function aoTocar(e: React.PointerEvent) {
    if (!aoMexer) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dedos.current.set(e.pointerId, ponto(e))
  }

  function aoMover(e: React.PointerEvent) {
    const antes = dedos.current.get(e.pointerId)
    if (!aoMexer || !antes) return
    const agora = ponto(e)
    const outros = [...dedos.current.entries()].filter(([id]) => id !== e.pointerId)

    if (outros.length === 0) {
      aoMexer({ dx: agora.x - antes.x, dy: agora.y - antes.y, escala: 1, giro: 0 })
    } else {
      // Dois dedos: compara a linha entre eles antes e depois do movimento
      const fixo = outros[0][1]
      const distAntes = Math.hypot(antes.x - fixo.x, antes.y - fixo.y)
      const distAgora = Math.hypot(agora.x - fixo.x, agora.y - fixo.y)
      const angAntes = Math.atan2(antes.y - fixo.y, antes.x - fixo.x)
      const angAgora = Math.atan2(agora.y - fixo.y, agora.x - fixo.x)
      aoMexer({
        dx: (agora.x - antes.x) / 2,
        dy: (agora.y - antes.y) / 2,
        escala: distAntes > 1 ? distAgora / distAntes : 1,
        giro: angAgora - angAntes,
      })
    }
    dedos.current.set(e.pointerId, agora)
  }

  function aoSoltar(e: React.PointerEvent) {
    dedos.current.delete(e.pointerId)
  }

  return (
    <canvas
      ref={canvas}
      className={aoMexer ? 'previa mexivel' : 'previa'}
      width={TELA.largura}
      height={TELA.altura}
      aria-label="Prévia da presilha"
      onPointerDown={aoTocar}
      onPointerMove={aoMover}
      onPointerUp={aoSoltar}
      onPointerCancel={aoSoltar}
    />
  )
}
