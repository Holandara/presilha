// Estado da conexao com a presilha para os componentes.
import { useCallback, useEffect, useState } from 'react'
import { cenaParaPlaca, type Cena } from '../lib/cena'
import { caixaDaMidia, chaveDoSticker, chaveDoVideo, stickerParaPlaca, videoParaPlaca } from '../lib/midia'
import { VIDEO } from '../lib/video'
import { ErroPresilha, Presilha } from '../lib/ble/presilha'

export type EstadoConexao = 'desconectada' | 'conectando' | 'conectada' | 'preparando' | 'enviando'

export function usePresilha(avisar: (mensagem: string) => void) {
  const [estado, setEstado] = useState<EstadoConexao>('desconectada')
  const [progresso, setProgresso] = useState<number | null>(null)
  const [bateria, setBateria] = useState<number | null>(null)
  const [presilha] = useState(() => new Presilha(() => setEstado('desconectada')))

  useEffect(() => () => presilha.desconectar(), [presilha])

  const mensagemDe = (erro: unknown) =>
    erro instanceof ErroPresilha ? erro.message : 'Não deu certo. Tente de novo.'

  const conectar = useCallback(async () => {
    setEstado('conectando')
    try {
      await presilha.escolherEConectar()
      setEstado('conectada')
      setBateria(await presilha.lerBateria())
    } catch (erro) {
      setEstado(presilha.conectada ? 'conectada' : 'desconectada')
      avisar(mensagemDe(erro))
    }
  }, [presilha, avisar])

  const enviar = useCallback(
    async (cena: Cena, virado: boolean) => {
      if (!presilha.jaEscolhida) {
        avisar('Toque em CONECTAR primeiro.')
        return
      }
      const aoProgresso = (fracao: number) => setProgresso(Math.round(fracao * 100))
      try {
        const midia = cena.midia
        if (midia?.tipo === 'imagem') {
          const sticker = stickerParaPlaca(cena)
          if (sticker) {
            setEstado('enviando')
            await presilha.enviarSticker(sticker, chaveDoSticker(cena), aoProgresso)
          }
        } else if (midia?.tipo === 'video') {
          setEstado('preparando')
          const video = await videoParaPlaca(cena, aoProgresso)
          if (!video) throw new ErroPresilha('Não consegui preparar o vídeo.')
          if (video.length > VIDEO.maxBytes) {
            throw new ErroPresilha('Vídeo pesado demais. Deixe ele menor na prévia.')
          }
          setEstado('enviando')
          setProgresso(0)
          await presilha.enviarVideo(video, chaveDoVideo(cena), aoProgresso)
        }
        setEstado('enviando')
        setProgresso(null)
        await presilha.enviarCena(cenaParaPlaca(cena, virado, caixaDaMidia(cena)))
        setBateria(await presilha.lerBateria())
        avisar('Enviado! Olha a presilha.')
      } catch (erro) {
        if (!(erro instanceof ErroPresilha)) console.error(erro)
        avisar(mensagemDe(erro))
      } finally {
        setProgresso(null)
        setEstado(presilha.conectada ? 'conectada' : 'desconectada')
      }
    },
    [presilha, avisar],
  )

  return { estado, progresso, bateria, conectar, enviar }
}
