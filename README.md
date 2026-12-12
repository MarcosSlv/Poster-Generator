# Sistema de Cartazes Promocionais

Sistema para criar cartazes de promoção prontos para impressão, usado no supermercado onde
trabalho. A partir dos dados de produto e preço — digitados um a um ou importados de uma
planilha — o sistema gera um PDF em A4 pronto para imprimir, reduzindo o tempo e os erros
do processo manual.

## Funcionalidades

- **Cartaz grande (A4)** — um produto por página.
- **Cartaz pequeno (A5)** — dois produtos por página.
- **Cartaz combo** — oferta do tipo "N unidades por R$ 10,00".
- **Modelos personalizados** — aba "Personalizado", com modelos definidos em arquivo no
  back-end. O primeiro é a **Oferta da Live**: chamada no topo, produto à direita, preço
  `DE`/`POR`, percentual de economia calculado sozinho e rodapé. Funciona no formulário,
  na planilha (com modelo `.xlsx` gerado na hora) e no assistente.
- **Entrada individual** — formulário para um cartaz de cada vez.
- **Importação de planilha** — `.xlsx`/`.xls` para gerar vários cartazes de uma vez
  (até 200 por envio), com validação de cabeçalhos e de linhas incompletas.
- **Assistente de formatação** — cole a lista de ofertas como ela chega ("CAFÉ PILÃO 500G
  R$ 20,99") e receba as linhas prontas. O assistente identifica sozinho o que é promoção
  normal e o que é combo, normaliza a medida para `UN`/`KG`, tira o `R$` do preço e devolve
  cada bloco na ordem de colunas do arquivo modelo. Cada bloco pode ser copiado como texto,
  para colar na planilha, ou baixado como `.xlsx` já preenchido, pronto para subir na
  importação de planilha. Um seletor escolhe o modelo: automático (padrão e combo), só
  padrão, só combo ou um modelo personalizado, com chamada e rodapé do lote editáveis.

## Tecnologias

- **Front-end:** React 18, Vite, Tailwind CSS, React Hook Form, Radix Tabs, Framer Motion,
  xlsx-js-style (fork do SheetJS que escreve estilo de célula)
- **Back-end:** Node.js, Express, TypeScript, pdfmake

## Estrutura

```
backend/          API Express que monta e serve os PDFs
  src/
    controllers/  validação do payload e resposta HTTP
    services/     montagem do PDF (layout, textos, geração, ajuste de fonte)
    templates/    modelos personalizados de cartaz (um arquivo por modelo)
    utils/        criação de diretório, limpeza de PDFs, fontes
front-end/        SPA React
  src/
    components/   UI e formulários de cartaz
    hooks/        leitura de planilha e ciclo de geração
    services/     cliente HTTP e parser de planilha
```

## Como rodar

Pré-requisitos: Node.js 18+ e Yarn.

### Back-end

```bash
cd backend && yarn install && cp .env.example .env && yarn dev
```

Sobe em `http://localhost:3333`.

### Front-end

```bash
cd front-end && yarn install && cp .env.example .env && yarn start
```

Sobe em `http://localhost:5173`. Ajuste `VITE_API_URL` no `.env` para apontar à API local.

## Variáveis de ambiente

### `backend/.env`

| Variável | Descrição |
|---|---|
| `PORT` | Porta do servidor (padrão `3333`) |
| `CORS_ORIGIN` | Origens liberadas, separadas por vírgula. **Se ficar vazio, todas as origens são aceitas** — defina em produção |
| `GEMINI_API_KEY` | Chave do [Google AI Studio](https://aistudio.google.com/apikey) usada pelo assistente. Sem ela a rota do assistente responde `503` e o resto segue funcionando |
| `GEMINI_MODEL` | Modelo do assistente (padrão `gemini-flash-lite-latest`, alias que acompanha a versão estável mais nova) |

### `front-end/.env`

| Variável | Descrição |
|---|---|
| `VITE_API_URL` | URL base da API, incluindo o sufixo `/api` |

## Scripts

| Comando | Onde | O que faz |
|---|---|---|
| `yarn dev` | backend | Servidor com recarga automática |
| `yarn build` | backend | Compila TypeScript para `dist/` |
| `yarn start` | backend | Roda a versão compilada |
| `yarn start` | front-end | Servidor de desenvolvimento do Vite |
| `yarn build` | front-end | Build de produção |
| `yarn lint` | front-end | ESLint |

## API

### Cartazes

Recebem `POST` com corpo `{ "sheet": [...] }` e devolvem `{ status, message, download }`,
onde `download` é a URL do PDF gerado.

| Rota | Campos obrigatórios de cada item |
|---|---|
| `POST /api/posters/big` | `produto`, `preco`, `medida` (opcional: `limite`) |
| `POST /api/posters/small` | `produto`, `preco`, `medida` (opcional: `limite`) |
| `POST /api/posters/combo` | `produto`, `medida`, `comboQtd` (o preço de cada unidade é calculado: R$ 10,00 ÷ `comboQtd`) |
| `POST /api/posters/custom/:id` | os campos obrigatórios do modelo `:id` (veja abaixo) |

`GET /api/posters/templates` lista os modelos personalizados: `id`, `label`, `description`,
`fields` (nome, rótulo, coluna da planilha, tipo, obrigatório, padrão) e `example`. O
front monta o formulário e o modelo de planilha a partir dessa lista. Na Oferta da Live
(`oferta-live`) os campos são `produto`, `precoDe`, `preco` e `medida`, mais os opcionais
`limite`, `chamada` e `rodape` (os dois últimos com texto padrão quando ausentes).

### Assistente

| Rota | Corpo | Resposta |
|---|---|---|
| `POST /api/assistant/format` | `{ "texto": "...", "modelo"?: "...", "fixos"?: {...} }` (texto até 5000 caracteres) | `{ status, blocos, avisos }` |

`modelo` é `auto` (padrão: separa promoção e combo), `promocional`, `combo` ou o `id` de um
modelo personalizado. Com um modelo personalizado, `fixos` traz os campos do lote
(`chamada`, `rodape`), que valem para todas as linhas.

Cada bloco traz `tipo` (`promocional`, `combo` ou o `id` do modelo) e `linhas` já no formato
aceito pelas rotas de cartaz. Linhas com campo obrigatório faltando são descartadas e viram
`avisos`.

Limites: 20 requisições por minuto por IP no geral e **5 por minuto na rota do assistente**,
200 itens por requisição e corpo de até 1 MB. Os PDFs gerados ficam disponíveis em
`/pdfs/<arquivo>` e são apagados após 1 hora.

## Modelos de planilha

O próprio sistema oferece os modelos para download, em "Dúvidas quanto ao modelo da
planilha? Veja aqui". Os cabeçalhos são reconhecidos sem diferenciar maiúsculas,
minúsculas ou espaços em volta.

| Tipo | Colunas, na ordem do arquivo |
|---|---|
| Padrão | `Produto`, `Medida`, `Preco`, `Limite` (opcional) |
| Combo | `Produto`, `Medida`, `Comboqtd` (uma coluna `Combovlr` antiga é ignorada) |
| Oferta da Live | `Chamada`, `Produto`, `PrecoDe`, `Preco`, `Medida`, `Limite`, `Rodape` (`Chamada`, `Limite` e `Rodape` opcionais) |

`Medida` é `UN` ou `KG` — a gramatura do produto fica no nome, não nesta coluna. `Preco` leva
só o número (`13,99`), sem `R# Sistema de Cartazes Promocionais

Sistema para criar cartazes de promoção prontos para impressão, usado no supermercado onde
trabalho. A partir dos dados de produto e preço — digitados um a um ou importados de uma
planilha — o sistema gera um PDF em A4 pronto para imprimir, reduzindo o tempo e os erros
do processo manual.

## Funcionalidades

- **Cartaz grande (A4)** — um produto por página.
- **Cartaz pequeno (A5)** — dois produtos por página.
- **Cartaz combo** — oferta do tipo "N unidades por R$ 10,00".
- **Modelos personalizados** — aba "Personalizado", com modelos definidos em arquivo no
  back-end. O primeiro é a **Oferta da Live**: chamada no topo, produto à direita, preço
  `DE`/`POR`, percentual de economia calculado sozinho e rodapé. Funciona no formulário,
  na planilha (com modelo `.xlsx` gerado na hora) e no assistente.
- **Entrada individual** — formulário para um cartaz de cada vez.
- **Importação de planilha** — `.xlsx`/`.xls` para gerar vários cartazes de uma vez
  (até 200 por envio), com validação de cabeçalhos e de linhas incompletas.
- **Assistente de formatação** — cole a lista de ofertas como ela chega ("CAFÉ PILÃO 500G
  R$ 20,99") e receba as linhas prontas. O assistente identifica sozinho o que é promoção
  normal e o que é combo, normaliza a medida para `UN`/`KG`, tira o `R$` do preço e devolve
  cada bloco na ordem de colunas do arquivo modelo. Cada bloco pode ser copiado como texto,
  para colar na planilha, ou baixado como `.xlsx` já preenchido, pronto para subir na
  importação de planilha. Um seletor escolhe o modelo: automático (padrão e combo), só
  padrão, só combo ou um modelo personalizado, com chamada e rodapé do lote editáveis.

## Tecnologias

- **Front-end:** React 18, Vite, Tailwind CSS, React Hook Form, Radix Tabs, Framer Motion,
  xlsx-js-style (fork do SheetJS que escreve estilo de célula)
- **Back-end:** Node.js, Express, TypeScript, pdfmake

## Estrutura

```
backend/          API Express que monta e serve os PDFs
  src/
    controllers/  validação do payload e resposta HTTP
    services/     montagem do PDF (layout, textos, geração, ajuste de fonte)
    templates/    modelos personalizados de cartaz (um arquivo por modelo)
    utils/        criação de diretório, limpeza de PDFs, fontes
front-end/        SPA React
  src/
    components/   UI e formulários de cartaz
    hooks/        leitura de planilha e ciclo de geração
    services/     cliente HTTP e parser de planilha
```

## Como rodar

Pré-requisitos: Node.js 18+ e Yarn.

### Back-end

```bash
cd backend && yarn install && cp .env.example .env && yarn dev
```

Sobe em `http://localhost:3333`.

### Front-end

```bash
cd front-end && yarn install && cp .env.example .env && yarn start
```

Sobe em `http://localhost:5173`. Ajuste `VITE_API_URL` no `.env` para apontar à API local.

## Variáveis de ambiente

### `backend/.env`

| Variável | Descrição |
|---|---|
| `PORT` | Porta do servidor (padrão `3333`) |
| `CORS_ORIGIN` | Origens liberadas, separadas por vírgula. **Se ficar vazio, todas as origens são aceitas** — defina em produção |
| `GEMINI_API_KEY` | Chave do [Google AI Studio](https://aistudio.google.com/apikey) usada pelo assistente. Sem ela a rota do assistente responde `503` e o resto segue funcionando |
| `GEMINI_MODEL` | Modelo do assistente (padrão `gemini-flash-lite-latest`, alias que acompanha a versão estável mais nova) |

### `front-end/.env`

| Variável | Descrição |
|---|---|
| `VITE_API_URL` | URL base da API, incluindo o sufixo `/api` |

## Scripts

| Comando | Onde | O que faz |
|---|---|---|
| `yarn dev` | backend | Servidor com recarga automática |
| `yarn build` | backend | Compila TypeScript para `dist/` |
| `yarn start` | backend | Roda a versão compilada |
| `yarn start` | front-end | Servidor de desenvolvimento do Vite |
| `yarn build` | front-end | Build de produção |
| `yarn lint` | front-end | ESLint |

## API

### Cartazes

Recebem `POST` com corpo `{ "sheet": [...] }` e devolvem `{ status, message, download }`,
onde `download` é a URL do PDF gerado.

| Rota | Campos obrigatórios de cada item |
|---|---|
| `POST /api/posters/big` | `produto`, `preco`, `medida` (opcional: `limite`) |
| `POST /api/posters/small` | `produto`, `preco`, `medida` (opcional: `limite`) |
| `POST /api/posters/combo` | `produto`, `medida`, `comboQtd` (o preço de cada unidade é calculado: R$ 10,00 ÷ `comboQtd`) |
| `POST /api/posters/custom/:id` | os campos obrigatórios do modelo `:id` (veja abaixo) |

`GET /api/posters/templates` lista os modelos personalizados: `id`, `label`, `description`,
`fields` (nome, rótulo, coluna da planilha, tipo, obrigatório, padrão) e `example`. O
front monta o formulário e o modelo de planilha a partir dessa lista. Na Oferta da Live
(`oferta-live`) os campos são `produto`, `precoDe`, `preco` e `medida`, mais os opcionais
`limite`, `chamada` e `rodape` (os dois últimos com texto padrão quando ausentes).

### Assistente

| Rota | Corpo | Resposta |
|---|---|---|
| `POST /api/assistant/format` | `{ "texto": "...", "modelo"?: "...", "fixos"?: {...} }` (texto até 5000 caracteres) | `{ status, blocos, avisos }` |

`modelo` é `auto` (padrão: separa promoção e combo), `promocional`, `combo` ou o `id` de um
modelo personalizado. Com um modelo personalizado, `fixos` traz os campos do lote
(`chamada`, `rodape`), que valem para todas as linhas.

Cada bloco traz `tipo` (`promocional`, `combo` ou o `id` do modelo) e `linhas` já no formato
aceito pelas rotas de cartaz. Linhas com campo obrigatório faltando são descartadas e viram
`avisos`.

Limites: 20 requisições por minuto por IP no geral e **5 por minuto na rota do assistente**,
200 itens por requisição e corpo de até 1 MB. Os PDFs gerados ficam disponíveis em
`/pdfs/<arquivo>` e são apagados após 1 hora.

## Modelos de planilha

O próprio sistema oferece os modelos para download, em "Dúvidas quanto ao modelo da
planilha? Veja aqui". Os cabeçalhos são reconhecidos sem diferenciar maiúsculas,
minúsculas ou espaços em volta.

| Tipo | Colunas, na ordem do arquivo |
|---|---|
| Padrão | `Produto`, `Medida`, `Preco`, `Limite` (opcional) |
| Combo | `Produto`, `Medida`, `Comboqtd` (uma coluna `Combovlr` antiga é ignorada) |
| Oferta da Live | `Chamada`, `Produto`, `PrecoDe`, `Preco`, `Medida`, `Limite`, `Rodape` (`Chamada`, `Limite` e `Rodape` opcionais) |

. No combo (10zão) o cartaz é sempre R$ 10,00: o preço de cada
unidade não é preenchido, sai de R$ 10,00 ÷ `Comboqtd` (2 → R$ 5,00, 3 → R$ 3,33).

Na Oferta da Live, `PrecoDe` precisa ser maior que `Preco`; o percentual de `ECONOMIZE` é
calculado e arredondado. Para quebrar a linha do produto num ponto escolhido, use Alt+Enter
dentro da célula (no formulário, Enter).

Célula de `Chamada` ou `Rodape` em branco tira esse texto do cartaz; sem a coluna na planilha,
todos os cartazes usam o texto padrão. Um texto que não cabe no espaço dele, nem no menor
tamanho de fonte, é recusado com a indicação do cartaz e do campo.

## Como criar um novo modelo de cartaz

1. Crie um arquivo em `backend/src/templates/` (use `ofertaLive.ts` como base) e exporte
   `defineTemplate({ ... })` com:
   - `id`, `label` e `description`: o `id` vai na URL e no nome da planilha.
   - `fields`: cada campo tem `name`, `label` (formulário), `column` (cabeçalho da planilha) e
     `type` (`text`, `price` ou `measure`), além de `required`, `default`, `placeholder`,
     `shared` (vale para o lote inteiro no assistente), `multiline`, `layout` (`full`/`half`) e
     `assistant` (explica o campo para a IA; sem ele, o campo não é pedido ao assistente).
   - `derive(row)` e `validate(row)` (opcionais): calculam campos extras e devolvem uma
     mensagem de erro, ou `null`.
   - `example`: linhas usadas no `.xlsx` modelo e na ajuda.
   - `elements`: os textos do cartaz, em pontos de uma página A4 (595 × 842). Cada um tem
     `text(row)`, `x`, `y` (topo da caixa), `width`, `fontSize` (um número ou uma lista do
     maior para o menor, e o sistema usa o maior que couber), `maxLines`/`maxHeight`,
     `alignment` e `when` (só desenha se esse campo estiver preenchido).
   - `assistant` (opcional): instruções e um exemplo para a IA. Sem ele, o modelo não aparece
     no seletor do assistente.
2. Registre o modelo em `backend/src/templates/index.ts`.

Os cartazes são impressos numa folha amarela pré-impressa com dois emblemas fixos no topo:
o selo "Alerta Preço Baixo", à esquerda, e o campo "Validade", à direita. As áreas deles ficam
em `backend/src/templates/sheet.ts`. Ao subir, o servidor avisa no log, com o prefixo
`[modelos]`, quando a caixa de algum texto de um modelo pode cair sobre essas áreas.

O front não precisa mudar: formulário, planilha, modelo `.xlsx` e seletor do assistente
são montados a partir de `GET /api/posters/templates`.
