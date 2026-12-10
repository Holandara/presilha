import type { ReactNode } from 'react'

export type CorBarra = 'verde' | 'rosa' | 'azul' | 'amarelo'

interface Props {
  titulo: string
  cor?: CorBarra
  semEspaco?: boolean // conteudo encostado na borda (usado na previa)
  children: ReactNode
}

// Janelinha retro com barra de titulo e os botoes _ [] X de enfeite.
export function Janela({ titulo, cor = 'verde', semEspaco = false, children }: Props) {
  return (
    <section className="janela">
      <header className={`janela-barra barra-${cor}`}>
        <span className="janela-titulo">{titulo}</span>
        <span className="janela-enfeite" aria-hidden="true">
          _ <span className="quadradinho" /> X
        </span>
      </header>
      <div className={semEspaco ? 'janela-conteudo sem-espaco' : 'janela-conteudo'}>{children}</div>
    </section>
  )
}
