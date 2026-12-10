import { useEffect, useRef } from 'react'
import { PALETA } from '../lib/cores'

interface Props {
  atual: string
  extras: string[] // cores criadas no "+"
  aoEscolher: (cor: string) => void
  aoCriar: (cor: string) => void
}

export function PaletaCores({ atual, extras, aoEscolher, aoCriar }: Props) {
  const seletor = useRef<HTMLInputElement>(null)

  // "input" muda a cor ao vivo enquanto arrasta; "change" (ao fechar o
  // seletor) guarda a cor nova na paleta.
  useEffect(() => {
    const campo = seletor.current
    if (!campo) return
    const guardar = () => aoCriar(campo.value.toUpperCase())
    campo.addEventListener('change', guardar)
    return () => campo.removeEventListener('change', guardar)
  }, [aoCriar])

  const cores = [...PALETA, ...extras.filter((c) => !(PALETA as readonly string[]).includes(c))]

  return (
    <div className="fileira">
      {cores.map((cor) => (
        <button
          key={cor}
          type="button"
          className={cor === atual.toUpperCase() ? 'cor marcada' : 'cor'}
          style={{ background: cor }}
          aria-label={`Cor ${cor}`}
          onClick={() => aoEscolher(cor)}
        />
      ))}
      <label className="cor mais" aria-label="Criar cor">
        +
        <input
          ref={seletor}
          type="color"
          value={atual.toLowerCase()}
          onChange={(e) => aoEscolher(e.target.value.toUpperCase())}
        />
      </label>
    </div>
  )
}
