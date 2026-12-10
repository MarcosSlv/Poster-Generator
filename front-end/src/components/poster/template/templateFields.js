// Regras do formulário gerado a partir dos campos que a API descreve.

export const PRICE_PATTERN = /^\d+([,.]\d{1,2})?$/;

export const MEASURES = ["UN", "KG"];

export const isFullWidth = (field) =>
  (field.layout ?? (field.type === "text" ? "full" : "half")) === "full";

export const defaultValues = (template) =>
  Object.fromEntries(template.fields.map((field) => [
    field.name,
    field.default ?? (field.type === "measure" ? MEASURES[0] : "")
  ]));
