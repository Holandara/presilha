import { useCallback, useEffect, useRef, useState } from 'react'
import { Botao } from './components/Botao'
import { Conexao } from './components/Conexao'
import { Editor } from './components/Editor'
import { Escolha } from './components/Escolha'
import { Janela } from './components/Janela'
import { MidiaJanela } from './components/MidiaJanela'
import { MinhasCenas } from './components/MinhasCenas'
import { Previa, type Gesto } from './components/Previa'
import { useBiblioteca } from './hooks/useBiblioteca'
import { usePresilha } from './hooks/usePresilha'
import { cenaNova, TELA, type Cena } from './lib/cena'
import { carregarImagem, mexer, posicaoInicial } from './lib/midia'
import { carregarVideo } from './lib/video'

export default function App() {
  const [cena, setCena] = useState<Cena>(cenaNova)
  const [convertendo, setConvertendo] = useState<number | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const timerAviso = useRef<number | undefined>(undefined)

  const avisar = useCallback((mensagem: string) => {
    setAviso(mensagem)
    window.clearTimeout(timerAviso.current)
    timerAviso.current = window.setTimeout(() => setAviso(null), 3500)
  }, [])
  useEffect(() => () => window.clearTimeout(timerAviso.current), [])

  const { estado, progresso, bateria, conectar, enviar } = usePresilha(avisar)
  const biblioteca = useBiblioteca()

  const mudar = (mudanca: Partial<Cena>) => setCena((atual) => ({ ...atual, ...mudanca }))
  const mexerMidia = (gesto: Partial<Gesto>) => setCena((atual) => ({ ...atual, ...mexer(atual, gesto) }))

  async function escolherImagem(arquivo: File) {
    try {
      const midia = await carregarImagem(arquivo)
      mudar({ midia, ...posicaoInicial(midia) })
    } catch {
      avisar('Não consegui abrir essa imagem.')
    }
  }

  async function escolherVideo(arquivo: File) {
    setConvertendo(0)
    try {
      const midia = await carregarVideo(arquivo, (f) => setConvertendo(Math.round(f * 100)))
      mudar({ midia, ...posicaoInicial(midia) })
    } catch (erro) {
      console.error(erro)
      avisar('Não consegui ler esse vídeo.')
    } finally {
      setConvertendo(null)
    }
  }

  async function salvar() {
    try {
      setCena(await biblioteca.salvarCena(cena))
      avisar('Cena salva!')
    } catch {
      avisar('Não consegui salvar. O navegador está sem espaço?')
    }
  }

  async function abrir(...args: Parameters<typeof biblioteca.abrirCena>) {
    try {
      setCena(await biblioteca.abrirCena(...args))
    } catch {
      avisar('Não consegui abrir essa cena.')
    }
  }

  function apagar(id: string) {
    void biblioteca.apagarCena(id)
    if (cena.id === id) mudar({ id: null })
  }

  const ocupada = estado === 'conectando' || estado === 'preparando' || estado === 'enviando'
  const textoEnviar =
    estado === 'preparando'
      ? `PREPARANDO ${progresso ?? 0}%`
      : estado === 'enviando'
        ? progresso === null
          ? 'ENVIANDO...'
          : `ENVIANDO ${progresso}%`
        : 'ENVIAR'

  return (
    <main className="pagina">
      <header className="topo">
        <h1>PRESILHA</h1>
        {bateria !== null && <span className="bateria">BATERIA {bateria}%</span>}
      </header>

      <Janela titulo="presilha.exe" cor="rosa" semEspaco>
        <Previa cena={cena} aoMexer={cena.midia ? mexerMidia : undefined} />
      </Janela>

      <Conexao estado={estado} aoConectar={conectar} />

      <Editor
        cena={cena}
        mudar={mudar}
        coresCriadas={biblioteca.cores}
        criarCor={biblioteca.adicionarCor}
      />

      <MidiaJanela
        cena={cena}
        convertendo={convertendo}
        aoEscolherImagem={escolherImagem}
        aoEscolherVideo={escolherVideo}
        aoRemover={() => mudar({ midia: null })}
        aoMexer={mexerMidia}
        aoCentralizar={() => mudar({ midiaX: TELA.largura / 2, midiaY: TELA.altura / 2 })}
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
        aoAbrir={abrir}
        aoApagar={apagar}
      />

      <Botao grande disabled={ocupada} onClick={() => enviar(cena, biblioteca.virado)}>
        {textoEnviar}
      </Botao>

      {aviso && (
        <div className="aviso" role="status">
          {aviso}
        </div>
      )}
    </main>
  )
}
