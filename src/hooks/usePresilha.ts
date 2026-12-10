// Estado da conexao com a presilha para os componentes.
import { useCallback, useEffect, useState } from 'react'
import { cenaParaPlaca, type Cena } from '../lib/cena'
import { ErroPresilha, Presilha } from '../lib/ble/presilha'

export type EstadoConexao = 'desconectada' | 'conectando' | 'conectada' | 'enviando'

export function usePresilha(avisar: (mensagem: string) => void) {
  const [estado, setEstado] = useState<EstadoConexao>('desconectada')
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
      setEstado('enviando')
      try {
        await presilha.enviarCena(cenaParaPlaca(cena, virado))
        setBateria(await presilha.lerBateria())
        avisar('Enviado! Olha a presilha.')
      } catch (erro) {
        avisar(mensagemDe(erro))
      } finally {
        setEstado(presilha.conectada ? 'conectada' : 'desconectada')
      }
    },
    [presilha, avisar],
  )

  return { estado, bateria, conectar, enviar }
}
