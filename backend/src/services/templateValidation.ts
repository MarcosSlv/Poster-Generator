import { PosterTemplate, TemplateRow } from "../templates/types";
import { asText, normalizePrice, parsePrice } from "./posterText";
import { MAX_ROWS } from "./sheetValidation";
import { overflowingFields } from "./templateRenderer";

const MEASURES = ["UN", "KG"];
const MAX_LISTED_PROBLEMS = 3;

export type TemplateValidation =
  | { ok: true; rows: TemplateRow[] }
  | { ok: false; message: string };

// problems = missing + invalid (+ a regra do modelo e o texto que não cabe, quando o resto passou).
type NormalizedRow = { row: TemplateRow; problems: string[]; missing: string[]; invalid: string[] };

// Mantém as quebras de linha escolhidas (Enter no formulário, Alt+Enter na
// planilha) e limpa espaços repetidos e linhas vazias.
const normalizeLines = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");

// Normaliza uma linha recebida (formulário, planilha ou assistente) para o
// formato impresso: preço "13,99", medida "UN"/"KG", texto em caixa alta.
// Campo ausente recebe o `default` do modelo; campo vazio continua vazio.
export const normalizeTemplateRow = (template: PosterTemplate, raw: Record<string, unknown>): NormalizedRow => {
  const row: TemplateRow = {};
  const missing: string[] = [];
  const invalid: string[] = [];

  template.fields.forEach((field) => {
    const value = raw[field.name];
    const text = value === undefined || value === null
      ? (field.default ?? "")
      : asText(value).trim();

    const label = field.label.toLowerCase();

    if (text === "") {
      row[field.name] = "";

      if (field.required) {
        missing.push(label);
      }

      return;
    }

    if (field.type === "price") {
      if (parsePrice(text) === null) {
        invalid.push(`${label} inválido`);
      }

      row[field.name] = normalizePrice(text);
      return;
    }

    if (field.type === "measure") {
      const measure = text.toUpperCase();

      if (!MEASURES.includes(measure)) {
        invalid.push(`${label} deve ser UN ou KG`);
      }

      row[field.name] = measure;
      return;
    }

    row[field.name] = normalizeLines(text).toUpperCase();
  });

  const problems = [...missing, ...invalid];

  const finalRow = { ...row, ...(template.derive?.(row) ?? {}) };

  if (problems.length === 0) {
    const ruleError = template.validate?.(row);

    if (ruleError) {
      problems.push(ruleError);
    }
  }

  if (problems.length === 0) {
    overflowingFields(template, finalRow).forEach((name) => {
      const label = template.fields.find((field) => field.name === name)?.label.toLowerCase() ?? name;

      problems.push(`${label} não cabe no cartaz`);
    });
  }

  return { row: finalRow, problems, missing, invalid };
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export const validateTemplateRows = (template: PosterTemplate, sheet: unknown): TemplateValidation => {
  if (!Array.isArray(sheet) || sheet.length === 0) {
    return { ok: false, message: "Nenhum item foi enviado para a criação dos cartazes." };
  }

  if (sheet.length > MAX_ROWS) {
    return { ok: false, message: `Limite de ${MAX_ROWS} cartazes por requisição excedido.` };
  }

  const rows: TemplateRow[] = [];
  const problems: string[] = [];

  sheet.forEach((item, index) => {
    const line = index + 1;

    if (!isPlainObject(item)) {
      problems.push(`cartaz ${line} (formato inválido)`);
      return;
    }

    const normalized = normalizeTemplateRow(template, item);

    if (normalized.problems.length > 0) {
      // O produto junto do número: quem lê acha o cartaz sem contar linhas.
      const produto = typeof item.produto === "string" ? item.produto.trim() : "";
      const name = produto !== "" ? `, ${produto}` : "";

      problems.push(`cartaz ${line}${name} (${normalized.problems.join(", ")})`);
      return;
    }

    rows.push(normalized.row);
  });

  if (problems.length > 0) {
    const listed = problems.slice(0, MAX_LISTED_PROBLEMS).join("; ");
    const remaining = problems.length - MAX_LISTED_PROBLEMS;

    return {
      ok: false,
      message: `Confira ${listed}${remaining > 0 ? ` e mais ${remaining}` : ""}.`
    };
  }

  return { ok: true, rows };
};
