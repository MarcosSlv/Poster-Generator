import { lineHeight } from "../services/textFit";
import { PosterTemplate, TemplateElement } from "./types";

// Folha A4 pré-impressa em que os cartazes saem: fundo amarelo com dois
// emblemas fixos no topo. Nenhum texto dos modelos pode cair nessas áreas.
// Medidas em pontos (A4 = 595 x 842), estimadas a partir de uma foto da folha,
// com folga. Se a arte da folha mudar, ajuste aqui.
export type SheetArea = { label: string; x: number; y: number; width: number; height: number };

export const PRINTED_SHEET_AREAS: SheetArea[] = [
  { label: "selo \"Alerta Preço Baixo\"", x: 0, y: 0, width: 295, height: 225 },
  { label: "campo \"Validade\"", x: 410, y: 0, width: 185.28, height: 142 }
];

const A4_WIDTH = 595.28;

// Maior caixa que o elemento pode ocupar: a largura toda e a altura máxima
// (maxHeight, ou as linhas permitidas no maior tamanho de fonte).
const elementBox = (element: TemplateElement) => {
  const sizes = Array.isArray(element.fontSize) ? element.fontSize : [element.fontSize];
  const height = element.maxHeight ?? (element.maxLines ?? 1) * lineHeight(sizes[0]);

  return { x: element.x, y: element.y, width: element.width ?? A4_WIDTH - element.x, height };
};

const overlaps = (a: Omit<SheetArea, "label">, b: Omit<SheetArea, "label">) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

// Elementos do modelo que podem ser desenhados sobre um emblema da folha.
export const sheetConflicts = (template: PosterTemplate): string[] =>
  template.elements.flatMap((element, index) => {
    const box = elementBox(element);
    const name = element.field ?? element.when ?? `elemento ${index + 1}`;

    return PRINTED_SHEET_AREAS
      .filter((area) => overlaps(box, area))
      .map((area) => `${template.id}: ${name} pode cair sobre o ${area.label}`);
  });
