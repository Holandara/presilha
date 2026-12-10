import { useEffect, useRef } from 'react'
import { TELA, type Cena } from '../lib/cena'
import { carregarFontes, desenharCena } from '../lib/desenhar'

// Pre-visualizacao animada, no tamanho real da tela da placa (ampliada).
export function Previa({ cena }: { cena: Cena }) {
  const canvas = useRef<HTMLCanvasElement>(null)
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

  return (
    <canvas
      ref={canvas}
      className="previa"
      width={TELA.largura}
      height={TELA.altura}
      aria-label="Prévia da presilha"
    />
  )
}
