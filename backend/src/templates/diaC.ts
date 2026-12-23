import { asPrice } from "../services/posterText";
import { defineTemplate } from "./types";

// Cartaz "Dia C": o cartaz grande padrão (produto, POR, preço, R$ e medida nas
// mesmas posições de BIG_POSTER) com a chamada "DIA C!" grande no topo à direita.
// Posições tiradas do PDF real da campanha (A4, Urbane-Bold).

const A4_WIDTH = 595.28;
// O cartaz grande usa 20pt de margem à direita: as caixas terminam em 575,28.
const BORDA_DIREITA = A4_WIDTH - 20;
// A chamada fica centralizada entre x 247 e a borda direita, com o topo em y 90.
const CHAMADA_X = 247;
const PRODUTO_X = 50;
const PRECO_X = 10;

export default defineTemplate({
  id: "dia-c",
  label: "Dia C",
  description: "Chamada \"DIA C!\" no topo, produto e preço grande, como o cartaz grande padrão.",
  fields: [
    {
      name: "chamada",
      label: "Chamada",
      column: "Chamada",
      type: "text",
      shared: true,
      default: "DIA C!",
      placeholder: "DIA C!"
    },
    {
      name: "produto",
      label: "Produto",
      column: "Produto",
      type: "text",
      required: true,
      multiline: true,
      placeholder: "FRANGO A PASSARINHO 1KG SEARA",
      assistant: "Descrição do produto, seguindo as regras do campo produto."
    },
    {
      name: "preco",
      label: "Preço",
      column: "Preco",
      type: "price",
      required: true,
      placeholder: "9,99",
      assistant: "Preço da oferta. Apenas o número, com vírgula decimal e duas casas: 9,99."
    },
    {
      name: "medida",
      label: "Medida",
      column: "Medida",
      type: "measure",
      required: true,
      assistant: "\"UN\" quando o produto tem gramatura ou embalagem; \"KG\" quando é vendido por quilo."
    },
    {
      name: "limite",
      label: "Limite",
      column: "Limite",
      type: "text",
      layout: "half",
      placeholder: "05 UN.",
      assistant: "Preencha só quando o texto disser que há limite por cliente, no formato \"05 UN.\". Sem limite no texto, devolva vazio."
    }
  ],
  assistant: {
    pasteHint: "Produto, gramatura e um preço só em cada linha. Para produto vendido por quilo, escreva KG. O limite por cliente é opcional.",
    instructions: "Cada oferta tem um preço só, o da oferta.",
    example: {
      input: [
        "FRANGO A PASSARINHO SEARA 1KG R$ 9,99",
        "Salsicha hot dog Copacol kg 7,99",
        "Leite em pó Ninho integral lata 380g 17,69 limite 3 por cliente"
      ].join("\n"),
      output: [
        { produto: "FRANGO A PASSARINHO 1KG SEARA", preco: "9,99", medida: "UN", limite: "" },
        { produto: "SALSICHA HOT DOG COPACOL", preco: "7,99", medida: "KG", limite: "" },
        { produto: "LEITE EM PÓ 380G INTEGRAL LATA NINHO", preco: "17,69", medida: "UN", limite: "03 UN." }
      ]
    }
  },
  example: [
    { chamada: "DIA C!", produto: "FRANGO A PASSARINHO 1KG SEARA", preco: "9,99", medida: "UN", limite: "" },
    { chamada: "DIA C!", produto: "SALSICHA HOT DOG COPACOL", preco: "7,99", medida: "KG", limite: "" },
    { chamada: "DIA C!", produto: "LEITE EM PÓ 380G INTEGRAL INSTA. LATA NINHO", preco: "17,69", medida: "UN", limite: "" }
  ],
  elements: [
    {
      when: "chamada",
      text: (row) => row.chamada,
      x: CHAMADA_X,
      y: 90,
      width: BORDA_DIREITA - CHAMADA_X,
      fontSize: [90, 80, 70, 60, 50],
      maxLines: 1,
      alignment: "center"
    },
    {
      field: "produto",
      text: (row) => row.produto,
      x: PRODUTO_X,
      y: 230,
      width: BORDA_DIREITA - PRODUTO_X,
      fontSize: [50, 46, 42, 38, 34, 30],
      // Do topo do produto até logo acima do "POR:".
      maxHeight: 265,
      alignment: "center"
    },
    {
      text: () => "POR:",
      x: 50,
      y: 500,
      fontSize: 30
    },
    {
      field: "preco",
      text: (row) => asPrice(row.preco),
      x: PRECO_X,
      y: 520,
      width: BORDA_DIREITA - PRECO_X,
      fontSize: [170, 150, 130, 110],
      maxLines: 1,
      alignment: "center"
    },
    {
      text: () => "R$",
      x: 17,
      y: 720,
      fontSize: 30
    },
    {
      text: (row) => row.medida,
      x: 0,
      y: 720,
      width: BORDA_DIREITA,
      fontSize: 30,
      alignment: "right"
    },
    {
      when: "limite",
      text: (row) => `LIMITADO A ${row.limite} POR CLIENTE`,
      x: PRECO_X,
      y: 760,
      width: BORDA_DIREITA - PRECO_X,
      fontSize: 24,
      alignment: "center"
    }
  ]
});
