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
  `DE`/`POR`, percentual de economia calculado sozinho e rodapé. O **Dia C** é o cartaz
  grande padrão com a chamada "DIA C!" no topo. Funcionam no formulário, na planilha
  (com modelo `.xlsx` gerado na hora) e no assistente.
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
backend/          API Express que monta os PDFs (local ou como função da Vercel)
  scripts/        export da lista de modelos para o front
  src/
    controllers/  validação do payload e resposta HTTP
    services/     montagem do PDF (layout, textos, geração, ajuste de fonte)
    templates/    modelos personalizados de cartaz (um arquivo por modelo)
    utils/        fonte Urbane e envio do PDF na resposta
front-end/        SPA React
  src/
    components/   UI e formulários de cartaz
    hooks/        leitura de planilha e ciclo de geração
    services/     cliente HTTP e parser de planilha
    generated/    lista de modelos gerada do backend (templates.json)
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
| `CORS_ORIGIN` | Origens liberadas, separadas por vírgula. Uma entrada pode ter `*` no lugar de parte do endereço (letras, números e hífen), para os previews da Vercel. **Se ficar vazio, todas as origens são aceitas** — defina em produção |
| `GEMINI_API_KEY` | Chave do [Google AI Studio](https://aistudio.google.com/apikey) usada pelo assistente. Sem ela a rota do assistente responde `503` e o resto segue funcionando |
| `GEMINI_MODEL` | Modelo do assistente (padrão `gemini-flash-lite-latest`, alias que acompanha a versão estável mais nova) |

### `front-end/.env`

| Variável | Descrição |
|---|---|
| `VITE_API_URL` | URL base da API, com ou sem o sufixo `/api` (o front acrescenta quando falta) |

## Scripts

| Comando | Onde | O que faz |
|---|---|---|
| `yarn dev` | backend | Servidor com recarga automática |
| `yarn build` | backend | Compila TypeScript para `dist/` |
| `yarn start` | backend | Roda a versão compilada |
| `yarn templates:export` | backend | Grava a lista de modelos em `front-end/src/generated/templates.json` |
| `yarn templates:check` | backend | Falha se essa lista estiver desatualizada |
| `yarn start` | front-end | Servidor de desenvolvimento do Vite |
| `yarn build` | front-end | Build de produção |
| `yarn lint` | front-end | ESLint |

## API

### Cartazes

Recebem `POST` com corpo `{ "sheet": [...] }` e devolvem o próprio PDF
(`Content-Type: application/pdf`). Nada é gravado no servidor. Erros vêm em JSON:
`{ status, message }`, com `400` para dados inválidos.

| Rota | Campos obrigatórios de cada item |
|---|---|
| `POST /api/posters/big` | `produto`, `preco`, `medida` (opcional: `limite`) |
| `POST /api/posters/small` | `produto`, `preco`, `medida` (opcional: `limite`) |
| `POST /api/posters/combo` | `produto`, `medida`, `comboQtd` (o preço de cada unidade é calculado: R$ 10,00 ÷ `comboQtd`) |
| `POST /api/posters/custom/:id` | os campos obrigatórios do modelo `:id` (veja abaixo) |

`GET /api/posters/templates` lista os modelos personalizados: `id`, `label`, `description`,
`fields` (nome, rótulo, coluna da planilha, tipo, obrigatório, padrão), `example` e
`assistantSample` (amostra de como colar a lista no assistente). O
front já traz uma cópia dessa lista (`front-end/src/generated/templates.json`), para as
abas abrirem sem esperar o servidor, e confere a rota em segundo plano. Na Oferta da Live
(`oferta-live`) os campos são `produto`, `precoDe`, `preco` e `medida`, mais os opcionais
`limite`, `chamada` e `rodape` (os dois últimos com texto padrão quando ausentes). No Dia C
(`dia-c`) são `produto`, `preco` e `medida`, mais os opcionais `limite` e `chamada`.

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
200 itens por requisição e corpo de até 1 MB. Na Vercel, cada instância da função tem o
seu contador: para o assistente, configure também uma regra de limite no Firewall do projeto.

## Modelos de planilha

O próprio sistema oferece os modelos para download, em "Dúvidas quanto ao modelo da
planilha? Veja aqui". Os cabeçalhos são reconhecidos sem diferenciar maiúsculas,
minúsculas ou espaços em volta.

| Tipo | Colunas, na ordem do arquivo |
|---|---|
| Padrão | `Produto`, `Medida`, `Preco`, `Limite` (opcional) |
| Combo | `Produto`, `Medida`, `Comboqtd` (uma coluna `Combovlr` antiga é ignorada) |
| Oferta da Live | `Chamada`, `Produto`, `PrecoDe`, `Preco`, `Medida`, `Limite`, `Rodape` (`Chamada`, `Limite` e `Rodape` opcionais) |
| Dia C | `Chamada`, `Produto`, `Preco`, `Medida`, `Limite` (`Chamada` e `Limite` opcionais) |

`Medida` é `UN` ou `KG` — a gramatura do produto fica no nome, não nesta coluna. `Preco` leva
só o número (`13,99`), sem `R$`. No combo (10zão) o cartaz é sempre R$ 10,00: o preço de cada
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
     no seletor do assistente. O `pasteSample` é a amostra de como colar a lista, mostrada em
     "Veja a amostra" (só para listas com colunas próprias; sem ele, vale a do padrão).
2. Registre o modelo em `backend/src/templates/index.ts`.
3. Rode `yarn templates:export` no backend e faça commit do `templates.json` gerado no
   front, para a aba do modelo novo abrir na hora.

Os cartazes são impressos numa folha amarela pré-impressa com dois emblemas fixos no topo:
o selo "Alerta Preço Baixo", à esquerda, e o campo "Validade", à direita. As áreas deles ficam
em `backend/src/templates/sheet.ts`. Ao subir, o servidor avisa no log, com o prefixo
`[modelos]`, quando a caixa de algum texto de um modelo pode cair sobre essas áreas.

Fora o passo 3, o front não precisa mudar: formulário, planilha, modelo `.xlsx` e seletor do
assistente são montados a partir da lista de modelos.

## Deploy

O front e o backend são dois projetos na Vercel, ligados ao mesmo repositório.

| Projeto | Root Directory | Variáveis |
|---|---|---|
| Front | `front-end` | `VITE_API_URL` = URL do projeto do backend (o `/api` no fim é opcional) |
| Backend | `backend` | `GEMINI_API_KEY`, `GEMINI_MODEL` (opcional), `CORS_ORIGIN` = URL do front e, para os previews, `https://poster-generator-*-<time>.vercel.app` |

No backend, a Vercel detecta o Express e usa o export padrão de `src/app.ts` como função,
sem configuração própria; a fonte entra na função pelo caminho escrito em `src/utils/fontFile.ts`. A fonte
Urbane fica só no servidor: o site nunca a serve, e cada PDF leva apenas as letras usadas.
