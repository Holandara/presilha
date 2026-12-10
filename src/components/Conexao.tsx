import type { EstadoConexao } from '../hooks/usePresilha'
import { temBluetooth } from '../lib/ble/presilha'
import { Botao } from './Botao'
import { Janela } from './Janela'

const TEXTO: Record<EstadoConexao, string> = {
  desconectada: 'DESCONECTADA',
  conectando: 'CONECTANDO...',
  conectada: 'CONECTADA',
  preparando: 'CONECTADA',
  enviando: 'ENVIANDO...',
}

interface Props {
  estado: EstadoConexao
  aoConectar: () => void
}

export function Conexao({ estado, aoConectar }: Props) {
  if (!temBluetooth()) {
    return (
      <Janela titulo="CONEXÃO" cor="amarelo">
        <p className="dica">
          ESTE NAVEGADOR NÃO TEM BLUETOOTH. NO IPHONE, ABRA ESTA PÁGINA NO APP BLUEFY. NO ANDROID OU
          NO COMPUTADOR, USE O CHROME.
        </p>
      </Janela>
    )
  }
  return (
    <Janela titulo="CONEXÃO" cor="amarelo">
      <div className="fileira centro">
        <span className="estado">{TEXTO[estado]}</span>
        {estado === 'desconectada' && <Botao onClick={aoConectar}>CONECTAR</Botao>}
      </div>
    </Janela>
  )
}
