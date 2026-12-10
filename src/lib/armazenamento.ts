// Guarda no navegador as cenas salvas, as cores criadas e o lado da cabeca.
// O sticker ou video de cada cena fica a parte, em midiaSalva.ts.
import type { Cena } from './cena'

// Cena como fica guardada: sem a midia, so com a marca de que ela existe.
export type CenaSalva = Omit<Cena, 'midia' | 'id'> & { id: string; temMidia: boolean }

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
  lerCenas: () => ler<CenaSalva[]>(CHAVE.cenas, []),
  gravarCenas: (cenas: CenaSalva[]) => gravar(CHAVE.cenas, cenas),
  lerCores: () => ler<string[]>(CHAVE.cores, []),
  gravarCores: (cores: string[]) => gravar(CHAVE.cores, cores),
  lerVirado: () => ler<boolean>(CHAVE.virado, false),
  gravarVirado: (virado: boolean) => gravar(CHAVE.virado, virado),
}
