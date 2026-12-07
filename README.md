# Cripto Agora 🪙

[![CI](https://github.com/Godoy94/crypto-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/Godoy94/crypto-tracker/actions/workflows/ci.yml)

Acompanhamento de criptomoedas com preço em **reais**. Fiz o app **duas vezes**, uma em **Angular** e outra em **React**, com as mesmas funcionalidades e o mesmo visual, para treinar consumo de API, gráfico feito à mão em SVG e formatação de valores no padrão brasileiro.

> É um projeto de estudo. Não é recomendação de investimento.

## O que o app faz

- Lista as 50 maiores moedas por valor de mercado, com preço em R$, variação de 24h (verde/vermelho) e valor de mercado.
- Busca na lista pelo nome ou pelo símbolo (por exemplo "sol" ou "Solana").
- Se a moeda não está no top 50, dá para procurar em todas as moedas da CoinGecko.
- Tela de detalhes com preço, variação de 24h e de 7 dias, máxima e mínima do dia, volume, recorde histórico, quantidade em circulação e link do site oficial.
- **Gráfico dos últimos 7 dias** desenhado em SVG, sem biblioteca, com mínimo, máximo e um resumo em texto para leitor de tela.
- Favoritas com estrela, salvas no `localStorage`, e uma aba só com elas.
- Botão de atualizar com o horário da última consulta.
- Estados de carregando, erro com nova tentativa e aviso específico quando a API gratuita limita as consultas (HTTP 429).

## API utilizada

[CoinGecko](https://www.coingecko.com/en/api), plano público gratuito, sem chave:

| Para quê | Endpoint |
| --- | --- |
| Lista e favoritas | `/coins/markets?vs_currency=brl&order=market_cap_desc&per_page=50` (com `ids=` para as favoritas) |
| Busca geral | `/search?query={texto}` |
| Detalhes | `/coins/{id}` |
| Gráfico | `/coins/{id}/market_chart?vs_currency=brl&days=7` |

O plano gratuito aceita poucas consultas por minuto, por isso o app não atualiza sozinho em intervalo curto.

## Tecnologias

| Pasta | Stack |
| --- | --- |
| [`angular/`](angular) | Angular 22 (standalone components, signals, `computed`, novo control flow), HttpClient + RxJS (`forkJoin`), Tailwind CSS 4, testes com Vitest e `HttpTestingController` |
| [`react/`](react) | React 19, Vite, TypeScript, Tailwind CSS 4, `fetch`, testes com Vitest e React Testing Library, lint com oxlint |

## Como rodar

Precisa do [Node.js](https://nodejs.org/) 22 ou 24 (o CI usa o 24).

### Angular

```bash
cd angular
npm install
npm start        # http://localhost:4200
npm test         # roda os testes uma vez
npm run build    # gera dist/angular/browser
```

### React

```bash
cd react
npm install
npm run dev      # http://localhost:5173
npm test
npm run lint
npm run build    # gera dist/
```

## Estrutura

```
crypto-tracker/
├── angular/src/app/
│   ├── app.ts / app.html            # abas, busca, lista e estados
│   ├── components/                  # coin-table, coin-detail, price-chart, change-badge, favorite-star
│   └── crypto/
│       ├── crypto.ts                # conversão, gráfico, busca, formatação e favoritas
│       └── coingecko.service.ts     # chamadas HTTP
├── react/src/
│   ├── App.tsx
│   ├── api/coingecko.ts             # chamadas fetch
│   ├── components/
│   └── lib/crypto.ts                # mesmo código de regras do Angular
└── .github/workflows/ci.yml
```

## Testes

Nada acessa a internet nos testes.

- **Regras** (`crypto.ts`, igual nas duas versões): conversão da resposta, valores ausentes, caminho SVG do gráfico (inclusive preço parado e poucos pontos), busca por nome ou símbolo, formatação em reais e porcentagem, erros e favoritas no `localStorage`.
- **Angular**: serviço com `HttpTestingController` e tela com o serviço falso.
- **React**: camada de API com `fetch` mockado e tela com React Testing Library e `user-event`.

As telas cobrem os mesmos cenários nas duas versões: lista carregada, erro com nova tentativa, limite da API, filtro, busca geral, detalhes com gráfico, erro no detalhe, favoritas e atualizar.

## Licença

[MIT](LICENSE) © Gustavo Godoy Domingues
