// Guarda os stickers e videos das cenas salvas no banco do navegador
// (IndexedDB), que aguenta arquivos grandes; o resto da cena fica no
// localStorage (armazenamento.ts).
import type { Midia } from './cena'

const BANCO = 'presilha'
const LOJA = 'midias'

interface MidiaGuardada {
  tipo: Midia['tipo']
  arquivos: Blob[]
  msPorQuadro: number
}

function abrirBanco(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open(BANCO, 1)
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(LOJA)
    pedido.onsuccess = () => resolve(pedido.result)
    pedido.onerror = () => reject(pedido.error)
  })
}

async function usar<T>(modo: IDBTransactionMode, acao: (loja: IDBObjectStore) => IDBRequest<T>) {
  const banco = await abrirBanco()
  try {
    return await new Promise<T>((resolve, reject) => {
      const pedido = acao(banco.transaction(LOJA, modo).objectStore(LOJA))
      pedido.onsuccess = () => resolve(pedido.result)
      pedido.onerror = () => reject(pedido.error)
    })
  } finally {
    banco.close()
  }
}

export async function guardarMidia(idCena: string, midia: Midia): Promise<void> {
  const dados: MidiaGuardada = { tipo: midia.tipo, arquivos: midia.arquivos, msPorQuadro: midia.msPorQuadro }
  await usar('readwrite', (loja) => loja.put(dados, idCena))
}

export async function lerMidia(idCena: string): Promise<Omit<Midia, 'id' | 'quadros'> | null> {
  const dados = await usar<MidiaGuardada | undefined>('readonly', (loja) => loja.get(idCena))
  return dados ?? null
}

export async function apagarMidia(idCena: string): Promise<void> {
  await usar('readwrite', (loja) => loja.delete(idCena))
}
