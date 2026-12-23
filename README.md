# Minha Quitandinha CASOF

Site de estoque da loja: https://mercadinho-casof.vercel.app (painel do dono em `/dono.html`).

- `site/` — o site publicado na Vercel (projeto `mercadinho-casof`).
- `estoque.json` — estoque atual lido pelo site (cada produto traz `b`, o código de barras da planilha, usado pelo botão "Ler código" do site) (`/api/estoque` mostra o mais novo entre este arquivo e o último envio pelo painel).
- `scripts/atualizar.cjs` — gera `estoque.json` a partir da planilha "Planograma completo" que chega por e-mail às 7h, 13h e 19h.

Atualizar à mão: `cd scripts && npm install && node atualizar.cjs <planilha.xlsx> <data-hora ISO>` e depois commit + push do `estoque.json`.
