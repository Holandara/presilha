import { useRef } from 'react'
import type { Cena } from '../lib/cena'
import { VIDEO } from '../lib/video'
import { Botao } from './Botao'
import { Janela } from './Janela'

interface Props {
  cena: Cena
  convertendo: number | null // % da conversao do video, ou null
  aoEscolherImagem: (arquivo: File) => void
  aoEscolherVideo: (arquivo: File) => void
  aoRemover: () => void
  aoMexer: (gesto: { escala?: number; giro?: number }) => void
  aoCentralizar: () => void
}

export function MidiaJanela(props: Props) {
  const { cena, convertendo } = props
  const campoImagem = useRef<HTMLInputElement>(null)
  const campoVideo = useRef<HTMLInputElement>(null)

  // Le o arquivo escolhido e limpa o campo (para poder escolher o mesmo de novo)
  const escolhido = (aoEscolher: (a: File) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0]
    e.target.value = ''
    if (arquivo) aoEscolher(arquivo)
  }

  const midia = cena.midia
  return (
    <Janela titulo="IMAGEM OU VÍDEO" cor="verde">
      <div className="fileira">
        <Botao onClick={() => campoImagem.current?.click()}>IMAGEM</Botao>
        <Botao disabled={convertendo !== null} onClick={() => campoVideo.current?.click()}>
          {convertendo === null ? 'VÍDEO' : `CONVERTENDO ${convertendo}%`}
        </Botao>
        {midia && <Botao onClick={props.aoRemover}>REMOVER</Botao>}
      </div>
      <input ref={campoImagem} type="file" accept="image/*" hidden onChange={escolhido(props.aoEscolherImagem)} />
      <input ref={campoVideo} type="file" accept="video/*" hidden onChange={escolhido(props.aoEscolherVideo)} />

      {midia && (
        <>
          {midia.tipo === 'video' && (
            <p className="dica">
              VÍDEO: {midia.quadros.length} QUADROS. USA OS PRIMEIROS {VIDEO.duracaoMs / 1000} SEGUNDOS.
            </p>
          )}
          <p className="dica">ARRASTE NA PRÉVIA PARA MOVER. DOIS DEDOS MUDAM O TAMANHO E GIRAM.</p>
          <div className="fileira">
            <Botao onClick={() => props.aoMexer({ escala: 0.85 })}>-</Botao>
            <Botao onClick={() => props.aoMexer({ escala: 1.18 })}>+</Botao>
            <Botao onClick={() => props.aoMexer({ giro: Math.PI / 2 })}>GIRAR</Botao>
            <Botao onClick={props.aoCentralizar}>CENTRO</Botao>
          </div>
        </>
      )}
    </Janela>
  )
}
