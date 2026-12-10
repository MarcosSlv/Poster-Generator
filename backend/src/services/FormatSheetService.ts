import { generateJson } from "./geminiClient";
import {
  RESPONSE_SCHEMA,
  SYSTEM_INSTRUCTION,
  forcedKindInstruction,
  templateInstruction,
  templateResponseSchema
} from "./assistantPrompt";
import { MAX_ROWS, REQUIRED_FIELDS, isFilled, validateSheet } from "./sheetValidation";
import { normalizePrice } from "./posterText";
import { normalizeTemplateRow } from "./templateValidation";
import { PosterTemplate } from "../templates/types";

const COMBO_TOTAL = 10;
const COMBO_TOLERANCE = 0.1;

export type AssistantKind = "promocional" | "combo";
export type AssistantRow = Record<string, string>;
// tipo é "promocional", "combo" ou o id de um modelo personalizado.
export type AssistantBlock = { tipo: string; linhas: AssistantRow[] };
export type FormatSheetResult = { blocos: AssistantBlock[]; avisos: string[] };

type RawRow = {
  tipo?: string;
  produto?: string;
  medida?: string;
  preco?: string;
  limite?: string;
  comboVlr?: string;
  comboQtd?: string;
};

const FIELD_LABELS: Record<string, string> = {
  produto: "produto",
  medida: "medida",
  preco: "preço",
  comboQtd: "quantidade do combo"
};

const clean = (value: unknown) => (typeof value === "string" ? value.trim() : "");

const normalizeQuantity = (value: unknown) => clean(value).replace(/\D/g, "");

const normalizeMeasure = (value: unknown) => {
  const text = clean(value).toUpperCase();

  return text === "KG" || text === "UN" ? text : "";
};

const toRow = (raw: RawRow): { tipo: AssistantKind; linha: AssistantRow } => {
  const produto = clean(raw.produto);
  const medida = normalizeMeasure(raw.medida);

  if (raw.tipo === "combo") {
    return {
      tipo: "combo",
      linha: { produto, medida, comboVlr: normalizePrice(raw.comboVlr), comboQtd: normalizeQuantity(raw.comboQtd) }
    };
  }

  return {
    tipo: "promocional",
    linha: { produto, medida, preco: normalizePrice(raw.preco), limite: clean(raw.limite) }
  };
};

const describeRow = (linha: AssistantRow, position: number) =>
  linha.produto !== "" ? linha.produto : `linha ${position}`;

const missingFields = (tipo: AssistantKind, linha: AssistantRow) =>
  (tipo === "combo" ? REQUIRED_FIELDS.combo : REQUIRED_FIELDS.default)
    .filter((field) => !isFilled(linha[field]))
    .map((field) => FIELD_LABELS[field] ?? field);

const comboIsOff = (linha: AssistantRow) => {
  const valor = Number(linha.comboVlr.replace(",", "."));
  const quantidade = Number(linha.comboQtd);

  if (!Number.isFinite(valor) || !Number.isFinite(quantidade) || quantidade === 0) {
    return false;
  }

  return Math.abs(valor * quantidade - COMBO_TOTAL) > COMBO_TOLERANCE;
};

// "auto" deixa a IA separar promoção e combo; "promocional" ou "combo" forçam o tipo.
export type AssistantMode = "auto" | AssistantKind;

export const formatSheetService = async (texto: string, modo: AssistantMode = "auto"): Promise<FormatSheetResult> => {
  const payload = await generateJson<{ linhas?: RawRow[] }>({
    systemInstruction: modo === "auto" ? SYSTEM_INSTRUCTION : forcedKindInstruction(modo),
    userText: texto,
    responseSchema: RESPONSE_SCHEMA
  });

  const recebidas = Array.isArray(payload.linhas) ? payload.linhas : [];
  const avisos: string[] = [];

  if (recebidas.length === 0) {
    return { blocos: [], avisos: ["Nenhuma oferta foi identificada no texto enviado."] };
  }

  if (recebidas.length > MAX_ROWS) {
    avisos.push(`Foram identificadas ${recebidas.length} ofertas: as primeiras ${MAX_ROWS} foram mantidas.`);
  }

  const grupos: Record<AssistantKind, AssistantRow[]> = { promocional: [], combo: [] };

  recebidas.slice(0, MAX_ROWS).forEach((raw, index) => {
    const { tipo, linha } = toRow(modo === "auto" ? raw : { ...raw, tipo: modo });
    const faltando = missingFields(tipo, linha);
    const descricao = describeRow(linha, index + 1);

    if (faltando.length > 0) {
      avisos.push(`${descricao}: não identifiquei ${faltando.join(", ")}. Linha descartada.`);
      return;
    }

    if (tipo === "combo" && comboIsOff(linha)) {
      avisos.push(`${descricao}: ${linha.comboQtd} x R$ ${linha.comboVlr} não fecha em R$ 10,00. Confira.`);
    }

    grupos[tipo].push(linha);
  });

  const blocos: AssistantBlock[] = [];

  (["promocional", "combo"] as AssistantKind[]).forEach((tipo) => {
    const linhas = grupos[tipo];

    if (linhas.length === 0) {
      return;
    }

    const validacao = validateSheet(linhas, tipo === "combo" ? REQUIRED_FIELDS.combo : REQUIRED_FIELDS.default);

    if (!validacao.ok) {
      avisos.push(validacao.message);
      return;
    }

    blocos.push({ tipo, linhas });
  });

  return { blocos, avisos };
};

// Formata a lista para um modelo personalizado. Os campos do lote (chamada,
// rodapé) vêm de `fixos`; os que não vierem usam o padrão do modelo.
export const formatTemplateSheetService = async (
  texto: string,
  template: PosterTemplate,
  fixos: Record<string, string>
): Promise<FormatSheetResult> => {
  const payload = await generateJson<{ linhas?: Record<string, unknown>[] }>({
    systemInstruction: templateInstruction(template),
    userText: texto,
    responseSchema: templateResponseSchema(template)
  });

  const recebidas = Array.isArray(payload.linhas) ? payload.linhas : [];
  const avisos: string[] = [];

  if (recebidas.length === 0) {
    return { blocos: [], avisos: ["Nenhuma oferta foi identificada no texto enviado."] };
  }

  if (recebidas.length > MAX_ROWS) {
    avisos.push(`Foram identificadas ${recebidas.length} ofertas: as primeiras ${MAX_ROWS} foram mantidas.`);
  }

  const sharedFields = template.fields.filter((field) => field.shared);
  const linhas: AssistantRow[] = [];

  recebidas.slice(0, MAX_ROWS).forEach((raw, index) => {
    const entrada: Record<string, unknown> = { ...raw };

    sharedFields.forEach((field) => {
      entrada[field.name] = fixos[field.name];
    });

    const { row, problems, missing } = normalizeTemplateRow(template, entrada);
    const descricao = describeRow({ produto: row.produto ?? "" }, index + 1);

    if (problems.length > 0) {
      const outros = problems.filter((problem) => !missing.includes(problem));
      const partes = [
        ...(missing.length > 0 ? [`não identifiquei ${missing.join(", ")}`] : []),
        ...outros
      ];

      avisos.push(`${descricao}: ${partes.join("; ")}. Linha descartada.`);
      return;
    }

    linhas.push(Object.fromEntries(template.fields.map((field) => [field.name, row[field.name] ?? ""])));
  });

  return {
    blocos: linhas.length > 0 ? [{ tipo: template.id, linhas }] : [],
    avisos
  };
};
