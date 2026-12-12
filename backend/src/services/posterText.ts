const MAX_WORD_LENGTH = 10;
const ABBREVIATED_LENGTH = 5;

export const asText = (value: unknown): string =>
  value === null || value === undefined ? "" : String(value);

export const asPrice = (value: unknown): string => asText(value).replace(".", ",");

// 10zão: o cartaz é sempre R$ 10,00, e o preço de cada unidade é R$ 10,00 dividido
// pela quantidade. Nunca vem de quem preenche. Vazio quando a quantidade não é válida.
export const COMBO_TOTAL = 10;

export const comboUnitPrice = (quantidade: unknown): string => {
  const quantity = Number(asText(quantidade).trim());

  return Number.isInteger(quantity) && quantity > 0
    ? (COMBO_TOTAL / quantity).toFixed(2).replace(".", ",")
    : "";
};

// Só pontos de milhar, sem centavos: "1.299", "12.500".
const THOUSANDS_ONLY = /^\d{1,3}(\.\d{3})+$/;

// Aceita "13,99", "13.99", "1.299", "R$ 1.299,99" e números; devolve o número ou null.
export const parsePrice = (value: unknown): number | null => {
  const text = asText(value).trim().replace(/[^\d.,]/g, "");

  if (text === "") {
    return null;
  }

  const normalized = text.includes(",") || THOUSANDS_ONLY.test(text)
    ? text.replace(/\./g, "").replace(",", ".")
    : text;
  const parsed = Number(normalized);

  return Number.isFinite(parsed) ? parsed : null;
};

// Preço no formato impresso no cartaz: "13,99". Vazio quando não dá para ler.
export const normalizePrice = (value: unknown): string => {
  const parsed = parsePrice(value);

  return parsed === null ? "" : parsed.toFixed(2).replace(".", ",");
};

export const formatText = (produto: unknown): string =>
  asText(produto)
    .split(" ")
    .map((palavra) => (palavra.length > MAX_WORD_LENGTH ? palavra.substring(0, ABBREVIATED_LENGTH) + "." : palavra))
    .join(" ")
    .toUpperCase();
