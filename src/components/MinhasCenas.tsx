import type { CenaSalva } from '../lib/armazenamento'
import { nomeDaCena } from '../lib/cena'
import { Botao } from './Botao'
import { Janela } from './Janela'

interface Props {
  cenas: CenaSalva[]
  atualId: string | null
  aoSalvar: () => void
  aoNova: () => void
  aoAbrir: (cena: CenaSalva) => void
  aoApagar: (id: string) => void
}

export function MinhasCenas({ cenas, atualId, aoSalvar, aoNova, aoAbrir, aoApagar }: Props) {
  return (
    <Janela titulo="MINHAS CENAS" cor="azul">
      <div className="fileira">
        <Botao onClick={aoSalvar}>SALVAR</Botao>
        <Botao onClick={aoNova}>NOVA</Botao>
      </div>
      {cenas.length > 0 && (
        <ul className="lista-cenas">
          {cenas.map((cena) => (
            <li key={cena.id}>
              <Botao className="esticado" marcado={cena.id === atualId} onClick={() => aoAbrir(cena)}>
                {nomeDaCena(cena)}
              </Botao>
              <Botao aria-label="Apagar cena" onClick={() => aoApagar(cena.id)}>
                X
              </Botao>
            </li>
          ))}
        </ul>
      )}
    </Janela>
  )
}
