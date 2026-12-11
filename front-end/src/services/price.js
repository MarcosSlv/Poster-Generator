// Preço digitado: "2,50", "2.50", "3", "R$ 19,99", "1.299,99" ou "1.299".
// Com vírgula, ou com grupos de três dígitos, o ponto é separador de milhar
// (a mesma leitura do servidor).
const DECIMAL_COMMA = /^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/;
const DECIMAL_DOT = /^\d+\.\d{1,2}$/;

// Sem vírgula e com três dígitos ou mais: "1999" provavelmente era "19,99".
const MISSING_SEPARATOR = /^\d{3,}$/;

export const PRICE_FORMAT_MESSAGE = "Use o formato 2,50 ou 2.50";

const cleanPrice = (text) => String(text ?? "").replace(/R\$/gi, "").replace(/\s+/g, "");

// Valor numérico do preço digitado, ou null enquanto não der para ler.
export const priceValue = (text) => {
  const value = cleanPrice(text);

  if (DECIMAL_DOT.test(value)) {
    return Number(value);
  }

  return DECIMAL_COMMA.test(value) ? Number(value.replace(/\./g, "").replace(",", ".")) : null;
};

// Preço como sai no cartaz: "19,99". Vazio quando não dá para ler.
export const formatPrice = (text) => {
  const value = priceValue(text);

  return value === null ? "" : value.toFixed(2).replace(".", ",");
};

// Sugestão para um preço sem vírgula ("1999" → "19,99"), ou null.
export const priceSuggestion = (text) => {
  const value = cleanPrice(text);

  return MISSING_SEPARATOR.test(value) ? formatPrice(String(Number(value) / 100)) : null;
};

// Problema de um preço preenchido, ou null (vazio fica para a regra de obrigatório).
export const priceProblem = (text) => {
  if (String(text ?? "").trim() === "") {
    return null;
  }

  const value = priceValue(text);

  if (value === null) {
    return PRICE_FORMAT_MESSAGE;
  }

  return value > 0 ? null : "O preço precisa ser maior que 0";
};

// 10zão: o cartaz é sempre R$ 10,00 e o preço de cada unidade é R$ 10,00 dividido
// pela quantidade ("2" → "5,00"). Vazio enquanto a quantidade não é válida.
export const COMBO_TOTAL = 10;

export const comboUnitPrice = (quantity) => {
  const value = Number(String(quantity ?? "").trim());

  return Number.isInteger(value) && value > 0 ? (COMBO_TOTAL / value).toFixed(2).replace(".", ",") : "";
};

// Regras do react-hook-form para um campo de preço.
export const priceRules = (requiredMessage) => ({
  ...(requiredMessage ? { required: requiredMessage } : {}),
  validate: { price: (value) => priceProblem(value) ?? true }
});
