import * as fs from "fs";
import path from "path";
import * as fontkit from "@foliojs-fork/fontkit";

import { TextRun } from "../templates/types";

// Mede o texto com a mesma fonte e o mesmo motor que o pdfmake usa para desenhar.
const fontPath = path.join(__dirname, "..", "utils", "fonts", "Urbane-Bold.ttf");
const font = fontkit.create(fs.readFileSync(fontPath));

// Altura de uma linha no pdfmake (ascendente + descendente), em pontos.
export const lineHeight = (fontSize: number): number =>
  ((font.ascent - font.descent) / font.unitsPerEm) * fontSize;

export const measureText = (text: string, fontSize: number, characterSpacing = 0): number =>
  (font.layout(text).advanceWidth / font.unitsPerEm) * fontSize + characterSpacing * text.length;

const countParagraphLines = (text: string, width: number, fontSize: number, characterSpacing: number): number => {
  const words = text.split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return 0;
  }

  let lines = 1;
  let current = "";

  for (const word of words) {
    if (measureText(word, fontSize, characterSpacing) > width) {
      return Infinity;
    }

    const candidate = current === "" ? word : `${current} ${word}`;

    if (measureText(candidate, fontSize, characterSpacing) <= width) {
      current = candidate;
    } else {
      lines += 1;
      current = word;
    }
  }

  return lines;
};

// Quantas linhas o texto ocupa numa caixa da largura dada, quebrando nos espaços
// e nas quebras de linha que vieram no texto. Infinity se alguma palavra não couber.
export const countLines = (text: string, width: number, fontSize: number, characterSpacing = 0): number =>
  text
    .split("\n")
    .filter((paragraph) => paragraph.trim() !== "")
    .reduce((total, paragraph) => total + countParagraphLines(paragraph, width, fontSize, characterSpacing), 0);

export type FitLimits = { maxLines?: number; maxHeight?: number };

const fits = (lines: number, fontSize: number, { maxLines = 1, maxHeight }: FitLimits) =>
  lines <= maxLines || (maxHeight !== undefined && lines * lineHeight(fontSize) <= maxHeight);

// Maior tamanho da lista (do maior para o menor) em que o texto cabe na largura,
// em até `maxLines` linhas ou até `maxHeight` pontos de altura. Se nenhum couber, usa o menor.
export const fitsAtSize = (
  text: string,
  width: number,
  fontSize: number,
  limits: FitLimits,
  characterSpacing = 0
): boolean => fits(countLines(text, width, fontSize, characterSpacing), fontSize, limits);

export const fitFontSize = (
  text: string,
  width: number,
  fontSizes: number[],
  limits: FitLimits,
  characterSpacing = 0
): number =>
  fontSizes.find((size) => fitsAtSize(text, width, size, limits, characterSpacing))
  ?? fontSizes[fontSizes.length - 1];

// Para textos com trechos de tamanhos diferentes (ex.: "DE:" menor que o preço),
// numa linha só: devolve a escala (1 = tamanho original) do maior tamanho da
// lista em que o conjunto cabe na largura.
const runsWidth = (runs: TextRun[], baseSize: number, scale: number) =>
  runs.reduce((total, run) => total + measureText(run.text, (run.fontSize ?? baseSize) * scale), 0);

// Se os trechos cabem numa linha da largura dada, no menor tamanho da lista.
export const runsFit = (runs: TextRun[], width: number, fontSizes: number[], baseSize: number): boolean =>
  runsWidth(runs, baseSize, fontSizes[fontSizes.length - 1] / fontSizes[0]) <= width;

export const fitRunsScale = (runs: TextRun[], width: number, fontSizes: number[], baseSize: number): number => {
  const widthAt = (scale: number) => runsWidth(runs, baseSize, scale);

  const size = fontSizes.find((candidate) => widthAt(candidate / fontSizes[0]) <= width)
    ?? fontSizes[fontSizes.length - 1];

  return size / fontSizes[0];
};
