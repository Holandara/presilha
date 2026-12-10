import { useCallback, useEffect, useRef, useState } from 'react'
import { Botao } from './components/Botao'
import { Conexao } from './components/Conexao'
import { Editor } from './components/Editor'
import { Escolha } from './components/Escolha'
import { Janela } from './components/Janela'
import { MinhasCenas } from './components/MinhasCenas'
import { Previa } from './components/Previa'
import { useBiblioteca } from './hooks/useBiblioteca'
import { usePresilha } from './hooks/usePresilha'
import { cenaNova, type Cena } from './lib/cena'

export default function App() {
  const [cena, setCena] = useState<Cena>(cenaNova)
  const [aviso, setAviso] = useState<string | null>(null)
  const timerAviso = useRef<number | undefined>(undefined)

  const avisar = useCallback((mensagem: string) => {
    setAviso(mensagem)
    window.clearTimeout(timerAviso.current)
    timerAviso.current = window.setTimeout(() => setAviso(null), 3000)
  }, [])
  useEffect(() => () => window.clearTimeout(timerAviso.current), [])

  const { estado, bateria, conectar, enviar } = usePresilha(avisar)
  const biblioteca = useBiblioteca()

  const mudar = (mudanca: Partial<Cena>) => setCena((atual) => ({ ...atual, ...mudanca }))

  function salvar() {
    setCena(biblioteca.salvarCena(cena))
    avisar('Cena salva!')
  }

  function apagar(id: string) {
    biblioteca.apagarCena(id)
    if (cena.id === id) mudar({ id: null })
  }

  const ocupada = estado === 'conectando' || estado === 'enviando'

  return (
    <main className="pagina">
      <header className="topo">
        <h1>PRESILHA</h1>
        {bateria !== null && <span className="bateria">BATERIA {bateria}%</span>}
      </header>

      <Janela titulo="presilha.exe" cor="rosa" semEspaco>
        <Previa cena={cena} />
      </Janela>

      <Conexao estado={estado} aoConectar={conectar} />

      <Editor
        cena={cena}
        mudar={mudar}
        coresCriadas={biblioteca.cores}
        criarCor={biblioteca.adicionarCor}
      />

      <Janela titulo="LADO DA CABEÇA" cor="rosa">
        <Escolha
          opcoes={[
            { valor: false, rotulo: 'NORMAL' },
            { valor: true, rotulo: 'VIRADO' },
          ]}
          valor={biblioteca.virado}
          aoMudar={biblioteca.mudarLado}
        />
      </Janela>

      <MinhasCenas
        cenas={biblioteca.cenas}
        atualId={cena.id}
        aoSalvar={salvar}
        aoNova={() => setCena(cenaNova())}
        aoAbrir={(salva) => setCena({ ...salva })}
        aoApagar={apagar}
      />

      <Botao grande disabled={ocupada} onClick={() => enviar(cena, biblioteca.virado)}>
        {estado === 'enviando' ? 'ENVIANDO...' : 'ENVIAR'}
      </Botao>

      {aviso && (
        <div className="aviso" role="status">
          {aviso}
        </div>
      )}
    </main>
  )
}
