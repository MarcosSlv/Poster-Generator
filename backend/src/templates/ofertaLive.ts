import { asPrice, parsePrice } from "../services/posterText";
import { defineTemplate } from "./types";

// Cartaz "Oferta da Live": chamada e produto numa coluna à direita, preço DE,
// POR e economia à esquerda, preço grande e rodapé. Posições tiradas do cartaz
// que era montado no Word (A4, Urbane-Bold), ajustadas aos emblemas da folha.

// Coluna do produto: de x 240 até 575 (20pt da borda direita).
const COLUNA_X = 240;
const COLUNA_LARGURA = 335;
// A chamada começa depois do selo "Alerta Preço Baixo" da folha.
const CHAMADA_X = 300;
const ESQUERDA_X = 47;
// Folga entre o "DE: R$…" e a coluna do produto.
const RESPIRO = 4;

const economia = (precoDe: string, preco: string) => {
  const de = parsePrice(precoDe);
  const por = parsePrice(preco);

  if (de === null || por === null || de <= 0) {
    return "";
  }

  // Com preço POR acima de zero, o arredondamento não chega a "100%".
  const percentual = Math.min(Math.round((1 - por / de) * 100), por > 0 ? 99 : 100);

  // Abaixo de 0,5% o arredondamento dá 0: sem "ECONOMIZE 0%!" no cartaz.
  return percentual > 0 ? String(percentual) : "";
};

export default defineTemplate({
  id: "oferta-live",
  label: "Oferta da Live",
  description: "Chamada no topo, produto à direita, preço DE e POR com o percentual de economia e rodapé.",
  fields: [
    {
      name: "chamada",
      label: "Chamada",
      column: "Chamada",
      type: "text",
      shared: true,
      default: "OFERTA DA LIVE!",
      placeholder: "OFERTA DA LIVE!"
    },
    {
      name: "produto",
      label: "Produto",
      column: "Produto",
      type: "text",
      required: true,
      multiline: true,
      placeholder: "SABÃO EM PÓ 1,4KG CX. TODO CICLO OMO",
      assistant: "Descrição do produto, seguindo as regras do campo produto."
    },
    {
      name: "precoDe",
      label: "Preço de",
      column: "PrecoDe",
      type: "price",
      required: true,
      greaterThan: "preco",
      placeholder: "27,99",
      assistant: "Preço antigo, o maior dos dois: o que vem depois de \"DE\", \"de\", \"era\" ou riscado. Apenas o número, com vírgula decimal e duas casas: 27,99."
    },
    {
      name: "preco",
      label: "Preço por",
      column: "Preco",
      type: "price",
      required: true,
      placeholder: "16,99",
      assistant: "Preço da oferta, o menor dos dois: o que vem depois de \"POR\", \"por\" ou \"agora\". Apenas o número, com vírgula decimal e duas casas: 16,99."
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
    },
    {
      name: "rodape",
      label: "Rodapé",
      column: "Rodape",
      type: "text",
      shared: true,
      default: "SOMENTE HOJE!",
      placeholder: "SOMENTE HOJE!"
    }
  ],
  derive: (row) => ({ economia: economia(row.precoDe, row.preco) }),
  validate: (row) => {
    const de = parsePrice(row.precoDe);
    const por = parsePrice(row.preco);

    if (de !== null && por !== null && de <= por) {
      return "o preço DE precisa ser maior que o POR";
    }

    return null;
  },
  assistant: {
    pasteSample: {
      hint: "Copie as colunas da planilha e cole direto, sem o cabeçalho. O preço antigo (De) vem antes do preço da oferta (Por). O limite por cliente é opcional.",
      columns: ["Produto", "Gramatura", "De", "Por", "Limite"],
      text: [
        "SABÃO EM PÓ OMO TODO CICLO CAIXA\t1,4KG\tR$ 27,99\tR$ 16,99",
        "HIDRATANTE NIVEA\t400ML\tR$ 22,99\tR$ 15,99\tLIMITE DE 3",
        "COXÃO MOLE\tPOR KG\tR$ 45,90\tR$ 36,90"
      ].join("\n")
    },
    instructions: "Cada oferta traz dois preços: o antigo (DE) e o da oferta (POR). O preço DE é sempre o maior. Se só houver um preço, coloque-o em preco e deixe precoDe vazio.",
    example: {
      input: [
        "SABÃO EM PÓ OMO TODO CICLO CAIXA 1,4KG DE R$ 27,99 POR R$ 16,99",
        "Detergente Ypê 500ml de 3,49 por 2,19",
        "HIDRATANTE NIVEA 400ML 22,99 15,99 LIMITE 3 POR CLIENTE",
        "Coxão mole kg de 45,90 por 36,90"
      ].join("\n"),
      output: [
        { produto: "SABÃO EM PÓ 1,4KG CAIXA TODO CICLO OMO", precoDe: "27,99", preco: "16,99", medida: "UN", limite: "" },
        { produto: "DETERGENTE 500ML YPÊ", precoDe: "3,49", preco: "2,19", medida: "UN", limite: "" },
        { produto: "HIDRATANTE 400ML NIVEA", precoDe: "22,99", preco: "15,99", medida: "UN", limite: "03 UN." },
        { produto: "COXÃO MOLE", precoDe: "45,90", preco: "36,90", medida: "KG", limite: "" }
      ]
    }
  },
  example: [
    { chamada: "OFERTA DA LIVE!", produto: "SABÃO EM PÓ 1,4KG CX. TODO CICLO OMO", precoDe: "27,99", preco: "16,99", medida: "UN", limite: "", rodape: "SOMENTE HOJE!" },
    { chamada: "OFERTA DA LIVE!", produto: "DETERGENTE 500ML YPÊ", precoDe: "3,49", preco: "2,19", medida: "UN", limite: "", rodape: "SOMENTE HOJE!" },
    { chamada: "OFERTA DA LIVE!", produto: "HIDRATANTE 400ML NIVEA", precoDe: "22,99", preco: "15,99", medida: "UN", limite: "", rodape: "SOMENTE HOJE!" }
  ],
  elements: [
    {
      // Entre os dois emblemas da folha (sheet.ts): à direita do selo
      // "Alerta Preço Baixo" e abaixo do campo "Validade".
      when: "chamada",
      text: (row) => row.chamada,
      x: CHAMADA_X,
      y: 145,
      width: COLUNA_X + COLUNA_LARGURA - CHAMADA_X,
      fontSize: [41, 36, 32, 28],
      maxLines: 2,
      alignment: "center"
    },
    {
      field: "produto",
      text: (row) => row.produto,
      x: COLUNA_X,
      y: 274.7,
      width: COLUNA_LARGURA,
      fontSize: [46, 42, 38, 34, 30, 26],
      // Do topo da coluna até logo acima do preço grande.
      maxHeight: 285,
      alignment: "center"
    },
    {
      field: "precoDe",
      text: (row) => [{ text: "DE: ", fontSize: 28 }, { text: `R$${asPrice(row.precoDe)}`, fontSize: 32 }],
      x: ESQUERDA_X,
      y: 417.1,
      // Até pouco antes da coluna do produto; preço DE muito alto diminui.
      width: COLUNA_X - ESQUERDA_X - RESPIRO,
      fontSize: [32, 28, 24, 20, 18]
    },
    {
      text: () => "POR:",
      x: 47,
      y: 463.8,
      fontSize: 28
    },
    {
      when: "economia",
      text: (row) => `ECONOMIZE ${row.economia}%!`,
      x: 48,
      y: 506.9,
      fontSize: 28
    },
    {
      field: "preco",
      text: (row) => asPrice(row.preco),
      x: 0,
      y: 525.5,
      width: 595.28,
      fontSize: [180, 160, 140, 120],
      maxLines: 1,
      alignment: "center",
      characterSpacing: -5
    },
    {
      text: () => "R$",
      x: 31,
      y: 738.4,
      fontSize: 24
    },
    {
      text: (row) => row.medida,
      x: 455,
      y: 738.4,
      width: 100,
      fontSize: 24,
      alignment: "right"
    },
    {
      when: "rodape",
      text: (row) => row.rodape,
      x: 0,
      y: 782.5,
      width: 595.28,
      fontSize: 22,
      alignment: "center"
    },
    {
      when: "limite",
      text: (row) => `LIMITADO A ${row.limite} POR CLIENTE`,
      x: 0,
      y: 812,
      width: 595.28,
      fontSize: 14,
      alignment: "center"
    }
  ]
});
