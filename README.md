# Presilha (web)

Editor da presilha de cabeça na versão web. Monta a cena (texto, cores, rolagem,
piscar) com prévia animada e envia para a placa por Bluetooth, direto do navegador.

Feito com **Vite + React + TypeScript**.

## Onde funciona

| Aparelho | Navegador |
| --- | --- |
| iPhone | app **Bluefy** (o Safari não tem Bluetooth na web) |
| Android | Chrome |
| Computador | Chrome ou Edge |

O Bluetooth na web só funciona em endereço **HTTPS** (ou `localhost`).

## Rodando no computador

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm run build    # gera a versão final em dist/
npm run lint     # confere o código
```

## Publicando no Netlify

O `netlify.toml` já tem tudo (comando `npm run build`, pasta `dist`).

- **Repositório só com esta pasta:** importe o repositório no Netlify e pronto.
- **Repositório com o projeto inteiro** (firmware, app e esta pasta): em
  *Site configuration → Build & deploy*, defina **Base directory** como `presilha-web`.

## Organização

```
src/
  lib/
    cena.ts           modelo da cena e o JSON que a placa recebe
    desenhar.ts       desenha a prévia com as mesmas regras da placa
    cores.ts          paleta de cores
    armazenamento.ts  cenas salvas, cores e lado (localStorage)
    ble/
      protocolo.ts    endereços e formato dos pacotes Bluetooth
      presilha.ts     conexão e envio (Web Bluetooth)
  hooks/
    usePresilha.ts    estado da conexão para a tela
    useBiblioteca.ts  cenas salvas, cores criadas e lado da cabeça
  components/         peças da interface (janela, botões, prévia...)
  styles/global.css   visual retrô
public/fonts/         Press Start 2P e Lato Bold (licença OFL, iguais às da placa)
```

## Protocolo (resumo)

Serviço `7c1a0001-5e3b-4f6a-9d2c-1b8e4a6f0c11`:

- `...0002` recebe os envios: `B` + tipo + tamanho (4 bytes), depois `D` + dados
  (quantos pacotes forem precisos) e por fim `E`. Tipo 1 = cena (JSON).
- `...0004` devolve a carga da bateria (0 a 100).

## Ainda não tem (existe no app Android)

- Sticker (imagem com fundo transparente)
- Vídeo
