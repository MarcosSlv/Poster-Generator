// Regras do formulário gerado a partir dos campos que a API descreve.

import { formatPrice, priceProblem, priceValue } from "../../../services/price";

export const MEASURES = ["UN", "KG"];

export const isFullWidth = (field) =>
  (field.layout ?? (field.type === "text" ? "full" : "half")) === "full";

// Colunas de cada campo numa grade de 6. Campos curtos seguidos dividem a linha:
// de três em três quando são múltiplos de três (preço, medida e limite, como no
// cartaz padrão), senão de dois em dois.
export const fieldColumns = (fields) => {
  const columns = {};
  let run = [];

  const closeRun = () => {
    const span = run.length % 3 === 0 ? "col-span-2" : "col-span-3";
    run.forEach((name) => { columns[name] = span; });
    run = [];
  };

  fields.forEach((field) => {
    if (isFullWidth(field)) {
      closeRun();
      columns[field.name] = "col-span-6";
    } else {
      run.push(field.name);
    }
  });
  closeRun();

  return columns;
};

export const defaultValues = (template) =>
  Object.fromEntries(template.fields.map((field) => [
    field.name,
    field.default ?? (field.type === "measure" ? MEASURES[0] : "")
  ]));

// Problema na comparação de um campo `greaterThan` (ex.: Preço de > Preço por),
// ou null enquanto os dois preços não estiverem completos ou estiverem certos.
export const comparisonProblem = (field, values, fields) => {
  if (!field.greaterThan) {
    return null;
  }

  const other = fields.find((item) => item.name === field.greaterThan);
  const value = priceValue(values[field.name]);
  const otherValue = priceValue(values[field.greaterThan]);

  if (!other || value === null || otherValue === null || value > otherValue) {
    return null;
  }

  return `Precisa ser maior que o ${other.label} (${formatPrice(values[field.greaterThan])})`;
};

// Desconto entre o campo `greaterThan` e o outro, em %, quando os dois estão certos.
export const discountPercent = (fields, values) => {
  const field = fields.find((item) => item.greaterThan);

  if (!field) {
    return null;
  }

  const from = priceValue(values[field.name]);
  const to = priceValue(values[field.greaterThan]);

  if (from === null || to === null || from <= to) {
    return null;
  }

  const percent = Math.min(Math.round((1 - to / from) * 100), to > 0 ? 99 : 100);

  return percent > 0 ? percent : null;
};

// Linha como a API espera: preços com vírgula e duas casas ("R$ 19,9" → "19,90").
export const preparedTemplateRow = (fields, row) => {
  const prepared = { ...row };

  fields.filter((field) => field.type === "price").forEach((field) => {
    prepared[field.name] = formatPrice(row[field.name]);
  });

  return prepared;
};

export const validationFor = (field, fields) => {
  const rules = field.required ? { required: "Campo obrigatório" } : {};

  const validate = {};

  if (field.type === "price") {
    validate.price = (value) => priceProblem(value) ?? true;
  }

  if (field.greaterThan) {
    validate.comparison = (_value, values) => comparisonProblem(field, values, fields) ?? true;
  }

  if (Object.keys(validate).length > 0) {
    rules.validate = validate;
  }

  // Mudar o outro preço revalida este (depois do primeiro envio).
  const dependents = fields.filter((item) => item.greaterThan === field.name).map((item) => item.name);

  if (dependents.length > 0) {
    rules.deps = dependents;
  }

  return rules;
};
