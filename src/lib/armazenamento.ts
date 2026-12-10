// Guarda no navegador as cenas salvas, as cores criadas e o lado da cabeca.
import type { Cena } from './cena'

const CHAVE = {
  cenas: 'presilha:cenas',
  cores: 'presilha:cores',
  virado: 'presilha:virado',
} as const

function ler<T>(chave: string, padrao: T): T {
  try {
    const texto = localStorage.getItem(chave)
    return texto === null ? padrao : (JSON.parse(texto) as T)
  } catch {
    return padrao // dado estragado ou navegador sem armazenamento
  }
}

function gravar(chave: string, valor: unknown): void {
  try {
    localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    // sem espaco ou modo privado: segue sem salvar
  }
}

export const armazenamento = {
  lerCenas: () => ler<Cena[]>(CHAVE.cenas, []),
  gravarCenas: (cenas: Cena[]) => gravar(CHAVE.cenas, cenas),
  lerCores: () => ler<string[]>(CHAVE.cores, []),
  gravarCores: (cores: string[]) => gravar(CHAVE.cores, cores),
  lerVirado: () => ler<boolean>(CHAVE.virado, false),
  gravarVirado: (virado: boolean) => gravar(CHAVE.virado, virado),
}
