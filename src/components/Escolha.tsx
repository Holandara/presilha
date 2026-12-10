import { Botao } from './Botao'

export interface Opcao<T> {
  valor: T
  rotulo: string
}

interface Props<T> {
  opcoes: readonly Opcao<T>[]
  valor: T
  aoMudar: (valor: T) => void
}

// Fileira de botoes em que so um fica marcado.
export function Escolha<T extends string | number | boolean>({ opcoes, valor, aoMudar }: Props<T>) {
  return (
    <div className="fileira">
      {opcoes.map((opcao) => (
        <Botao
          key={String(opcao.valor)}
          marcado={opcao.valor === valor}
          onClick={() => aoMudar(opcao.valor)}
        >
          {opcao.rotulo}
        </Botao>
      ))}
    </div>
  )
}
