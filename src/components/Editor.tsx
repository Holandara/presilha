// Controles da cena: texto, fonte, tamanho, cores e animacao.
import type { Cena, Fonte, Piscar, Rolagem } from '../lib/cena'
import { Botao } from './Botao'
import { Escolha, type Opcao } from './Escolha'
import { Janela } from './Janela'
import { PaletaCores } from './PaletaCores'

const FONTES: Opcao<Fonte>[] = [
  { valor: 'pixel', rotulo: 'PIXEL' },
  { valor: 'normal', rotulo: 'NORMAL' },
]

const ROLAGENS: Opcao<Rolagem>[] = [
  { valor: 'none', rotulo: 'PARADO' },
  { valor: 'scroll_left', rotulo: 'ESQUERDA' },
  { valor: 'scroll_right', rotulo: 'DIREITA' },
  { valor: 'scroll_up', rotulo: 'CIMA' },
  { valor: 'scroll_down', rotulo: 'BAIXO' },
]

const VELOCIDADES: Opcao<number>[] = [
  { valor: 30, rotulo: 'LENTO' },
  { valor: 60, rotulo: 'MÉDIO' },
  { valor: 120, rotulo: 'RÁPIDO' },
  { valor: 200, rotulo: 'TURBO' },
]

const PISCADAS: Opcao<Piscar>[] = [
  { valor: 'none', rotulo: 'NÃO' },
  { valor: 'text', rotulo: 'TEXTO' },
  { valor: 'bg', rotulo: 'FUNDO' },
  { valor: 'all', rotulo: 'TUDO' },
]

interface Props {
  cena: Cena
  mudar: (mudanca: Partial<Cena>) => void
  coresCriadas: string[]
  criarCor: (cor: string) => void
}

export function Editor({ cena, mudar, coresCriadas, criarCor }: Props) {
  return (
    <>
      <Janela titulo="TEXTO" cor="rosa">
        <input
          className="campo"
          value={cena.texto}
          maxLength={80}
          onChange={(e) => mudar({ texto: e.target.value })}
          aria-label="Texto da presilha"
        />
      </Janela>

      <Janela titulo="FONTE" cor="azul">
        <Escolha opcoes={FONTES} valor={cena.fonte} aoMudar={(fonte) => mudar({ fonte })} />
      </Janela>

      <Janela titulo="TAMANHO" cor="amarelo">
        <div className="fileira centro">
          <Botao onClick={() => mudar({ tamanho: Math.max(1, cena.tamanho - 1) })}>-</Botao>
          <span className="numero">{cena.tamanho}</span>
          <Botao onClick={() => mudar({ tamanho: Math.min(6, cena.tamanho + 1) })}>+</Botao>
        </div>
      </Janela>

      <Janela titulo="COR DO TEXTO" cor="verde">
        <PaletaCores
          atual={cena.corTexto}
          extras={coresCriadas}
          aoEscolher={(corTexto) => mudar({ corTexto })}
          aoCriar={criarCor}
        />
      </Janela>

      <Janela titulo="COR DO FUNDO" cor="rosa">
        <PaletaCores
          atual={cena.corFundo}
          extras={coresCriadas}
          aoEscolher={(corFundo) => mudar({ corFundo })}
          aoCriar={criarCor}
        />
      </Janela>

      <Janela titulo="ROLAGEM" cor="azul">
        <Escolha opcoes={ROLAGENS} valor={cena.rolagem} aoMudar={(rolagem) => mudar({ rolagem })} />
      </Janela>

      <Janela titulo="VELOCIDADE" cor="amarelo">
        <Escolha
          opcoes={VELOCIDADES}
          valor={cena.velocidade}
          aoMudar={(velocidade) => mudar({ velocidade })}
        />
      </Janela>

      <Janela titulo="PISCAR" cor="verde">
        <Escolha opcoes={PISCADAS} valor={cena.piscar} aoMudar={(piscar) => mudar({ piscar })} />
      </Janela>
    </>
  )
}
