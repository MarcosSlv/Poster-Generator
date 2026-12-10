import { Content, TDocumentDefinitions } from "pdfmake/interfaces";

import { PosterTemplate, TemplateElement, TemplateRow, TextRun } from "../templates/types";
import { writePdf } from "./GeneratePostersService";
import { fitFontSize, fitRunsScale, fitsAtSize, runsFit } from "./textFit";

const A4_WIDTH = 595.28;

// O texto do elemento nesta linha e a caixa onde ele é desenhado; null quando não aparece.
const resolveElement = (element: TemplateElement, row: TemplateRow) => {
  if (element.when && !row[element.when]) {
    return null;
  }

  const value = element.text(row);

  if (typeof value === "string" && value.trim() === "") {
    return null;
  }

  return {
    value,
    width: element.width ?? A4_WIDTH - element.x,
    sizes: Array.isArray(element.fontSize) ? element.fontSize : [element.fontSize],
    characterSpacing: element.characterSpacing ?? 0,
    limits: { maxLines: element.maxLines, maxHeight: element.maxHeight }
  };
};

// Campos cujo texto não cabe na caixa nem no menor tamanho de fonte: desenhados
// assim, invadiriam os outros elementos do cartaz.
export const overflowingFields = (template: PosterTemplate, row: TemplateRow): string[] =>
  template.elements.flatMap((element) => {
    const resolved = resolveElement(element, row);

    if (!resolved) {
      return [];
    }

    const { value, width, sizes, characterSpacing, limits } = resolved;
    const smallest = sizes[sizes.length - 1];
    const fits = Array.isArray(value)
      ? runsFit(value, width, sizes, sizes[0])
      : fitsAtSize(value, width, smallest, limits, characterSpacing);
    const field = element.field ?? element.when;

    return fits || !field ? [] : [field];
  });

const renderElement = (element: TemplateElement, row: TemplateRow): Content | null => {
  const resolved = resolveElement(element, row);

  if (!resolved) {
    return null;
  }

  const { value, width, sizes, characterSpacing, limits } = resolved;

  let text: string | TextRun[] = value;
  let fontSize = sizes[0];

  if (sizes.length > 1 && typeof value === "string") {
    fontSize = fitFontSize(value, width, sizes, limits, characterSpacing);
  } else if (sizes.length > 1 && Array.isArray(value)) {
    const scale = fitRunsScale(value, width, sizes, sizes[0]);

    fontSize = sizes[0] * scale;
    text = value.map((run) => ({ ...run, fontSize: (run.fontSize ?? sizes[0]) * scale }));
  }

  // Uma coluna de largura fixa: absolutePosition sozinho usaria a página toda.
  return {
    columns: [{
      width,
      text,
      fontSize,
      bold: true,
      alignment: element.alignment ?? "left",
      ...(characterSpacing ? { characterSpacing } : {})
    }],
    absolutePosition: { x: element.x, y: element.y }
  } as Content;
};

const renderPage = (template: PosterTemplate, row: TemplateRow, hasNext: boolean): Content => {
  const stack = template.elements
    .map((element) => renderElement(element, row))
    .filter((content): content is Content => content !== null);

  if (hasNext) {
    stack.push({ text: "", pageBreak: "after" });
  }

  return { stack };
};

export const buildTemplateDocument = (template: PosterTemplate, rows: TemplateRow[]): TDocumentDefinitions => ({
  pageSize: "A4",
  pageMargins: [0, 0, 0, 0],
  content: rows.map((row, index) => renderPage(template, row, index < rows.length - 1)),
  defaultStyle: {
    font: "Urbane",
    bold: true
  }
});

export const generateTemplatePosters = (
  template: PosterTemplate,
  rows: TemplateRow[],
  outputFilePath: string
): Promise<void> => writePdf(buildTemplateDocument(template, rows), outputFilePath);
