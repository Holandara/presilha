// Cenas salvas, cores criadas e lado da cabeca, guardados no navegador.
import { useState } from 'react'
import type { Cena } from '../lib/cena'
import { armazenamento } from '../lib/armazenamento'

export function useBiblioteca() {
  const [cenas, setCenas] = useState<Cena[]>(armazenamento.lerCenas)
  const [cores, setCores] = useState<string[]>(armazenamento.lerCores)
  const [virado, setVirado] = useState<boolean>(armazenamento.lerVirado)

  // Salva uma cena nova ou atualiza a que tem o mesmo id. Devolve a cena com id.
  function salvarCena(cena: Cena): Cena {
    const salva = { ...cena, id: cena.id ?? String(Date.now()) }
    const novas = cenas.some((c) => c.id === salva.id)
      ? cenas.map((c) => (c.id === salva.id ? salva : c))
      : [...cenas, salva]
    setCenas(novas)
    armazenamento.gravarCenas(novas)
    return salva
  }

  function apagarCena(id: string) {
    const novas = cenas.filter((c) => c.id !== id)
    setCenas(novas)
    armazenamento.gravarCenas(novas)
  }

  function adicionarCor(cor: string) {
    if (cores.includes(cor)) return
    const novas = [...cores, cor]
    setCores(novas)
    armazenamento.gravarCores(novas)
  }

  function mudarLado(novo: boolean) {
    setVirado(novo)
    armazenamento.gravarVirado(novo)
  }

  return { cenas, cores, virado, salvarCena, apagarCena, adicionarCor, mudarLado }
}
