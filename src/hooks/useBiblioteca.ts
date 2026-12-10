// Cenas salvas, cores criadas e lado da cabeca, guardados no navegador.
import { useState } from 'react'
import { cenaNova, novoIdDeMidia, type Cena } from '../lib/cena'
import { armazenamento, type CenaSalva } from '../lib/armazenamento'
import { apagarMidia, guardarMidia, lerMidia } from '../lib/midiaSalva'

export function useBiblioteca() {
  const [cenas, setCenas] = useState<CenaSalva[]>(armazenamento.lerCenas)
  const [cores, setCores] = useState<string[]>(armazenamento.lerCores)
  const [virado, setVirado] = useState<boolean>(armazenamento.lerVirado)

  function gravarLista(novas: CenaSalva[]) {
    setCenas(novas)
    armazenamento.gravarCenas(novas)
  }

  // Salva uma cena nova ou atualiza a que tem o mesmo id. Devolve a cena com id.
  async function salvarCena(cena: Cena): Promise<Cena> {
    const id = cena.id ?? String(Date.now())
    if (cena.midia) await guardarMidia(id, cena.midia)
    else await apagarMidia(id)

    const { midia, ...resto } = cena
    const salva: CenaSalva = { ...resto, id, temMidia: midia !== null }
    gravarLista(
      cenas.some((c) => c.id === id) ? cenas.map((c) => (c.id === id ? salva : c)) : [...cenas, salva],
    )
    return { ...cena, id }
  }

  // Abre uma cena salva, com o sticker ou video dela.
  async function abrirCena(salva: CenaSalva): Promise<Cena> {
    const { temMidia, ...resto } = salva
    // cenaNova() completa campos que cenas antigas ainda nao tinham
    const cena: Cena = { ...cenaNova(), ...resto, midia: null }
    if (!temMidia) return cena
    const guardada = await lerMidia(salva.id)
    if (!guardada) return cena
    const quadros = await Promise.all(guardada.arquivos.map((a) => createImageBitmap(a)))
    return { ...cena, midia: { ...guardada, id: novoIdDeMidia(), quadros } }
  }

  async function apagarCena(id: string) {
    gravarLista(cenas.filter((c) => c.id !== id))
    await apagarMidia(id)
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

  return { cenas, cores, virado, salvarCena, abrirCena, apagarCena, adicionarCor, mudarLado }
}
