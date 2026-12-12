import diaC from "./diaC";
import ofertaLive from "./ofertaLive";
import { sheetConflicts } from "./sheet";
import { PosterTemplate } from "./types";

// Para criar um modelo novo: copie ofertaLive.ts, ajuste campos e posições
// e acrescente o import nesta lista.
const TEMPLATES: PosterTemplate[] = [ofertaLive, diaC];

// Aviso no log ao subir o servidor: texto que pode cair sobre os emblemas da folha.
TEMPLATES.flatMap(sheetConflicts).forEach((conflict) => console.warn(`[modelos] ${conflict}`));

export const listTemplates = (): PosterTemplate[] => TEMPLATES;

export const getTemplate = (id: string): PosterTemplate | undefined =>
  TEMPLATES.find((template) => template.id === id);
