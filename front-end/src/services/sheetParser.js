import XLSX from 'xlsx-js-style';

export const SHEET_LAYOUTS = {
  standard: {
    requiredHeaders: ["produto", "medida", "preco"],
    currencyHeaders: ["preco"],
    headerAliases: {},
    headerLabels: { produto: "Produto", medida: "Medida", preco: "Preco", limite: "Limite" },
    columns: ["produto", "medida", "preco", "limite"],
    columnLabels: ["Produto", "Medida", "Preco", "Limite"]
  },
  combo: {
    requiredHeaders: ["produto", "medida", "combovlr", "comboqtd"],
    currencyHeaders: ["combovlr"],
    headerAliases: { combovlr: "comboVlr", comboqtd: "comboQtd" },
    headerLabels: { produto: "Produto", medida: "Medida", combovlr: "Combovlr", comboqtd: "Comboqtd" },
    columns: ["produto", "medida", "comboVlr", "comboQtd"],
    columnLabels: ["Produto", "Medida", "Combovlr", "Comboqtd"]
  }
};

// Layout de planilha de um modelo personalizado, a partir dos campos que a API descreve.
// Os cabeçalhos são comparados em minúsculas, como nos modelos padrão e combo.
export const templateSheetLayout = (template) => {
  const header = (field) => field.column.trim().toLowerCase();

  return {
    requiredHeaders: template.fields.filter((field) => field.required).map(header),
    currencyHeaders: template.fields.filter((field) => field.type === 'price').map(header),
    headerAliases: Object.fromEntries(template.fields.map((field) => [header(field), field.name])),
    headerLabels: Object.fromEntries(template.fields.map((field) => [header(field), field.column])),
    // Linha sem esta coluna preenchida é ignorada (resto de planilha, rodapé de lista).
    keyHeader: header(template.fields.find((field) => field.required) ?? template.fields[0]),
    columns: template.fields.map((field) => field.name),
    columnLabels: template.fields.map((field) => field.column)
  };
};

export const rowsToTsv = (rows, columns) =>
  rows
    .map((row) => columns.map((column) => String(row[column] ?? '')).join('\t'))
    .join('\n');

export const MESSAGES = {
  invalidHeaders: "Cabeçalhos da planilha incorretos.",
  noValidRows: "Nenhuma linha válida foi encontrada na planilha.",
  unreadable: "Erro ao ler o arquivo. Certifique-se de que está tudo correto na planilha."
};

// Só pontos de milhar, sem centavos: "1.299", "12.500".
const THOUSANDS_ONLY = /^\d{1,3}(\.\d{3})+$/;

// "1.299,99" → "1299.99" e "1.299" → "1299": com vírgula decimal, ou com grupos
// de três dígitos, o ponto é separador de milhar.
const normalizeDecimal = (text) =>
  text.includes(',') || THOUSANDS_ONLY.test(text) ? text.replace(/\./g, '').replace(',', '.') : text;

export const formatCurrency = (value) => {
  if (value === null || value === undefined || value === '') {
    return '';
  }

  const numValue = typeof value === 'number' ? value : parseFloat(normalizeDecimal(String(value).trim()));

  if (isNaN(numValue)) {
    return String(value);
  }

  return numValue.toFixed(2).replace('.', ',');
};

const isEmpty = (value) =>
  value === null || value === undefined || String(value).trim() === '';

const readHeaders = (headerRow) =>
  headerRow
    .map((name, column) => ({ name: String(name ?? '').trim().toLowerCase(), column }))
    .filter((header) => header.name !== '');

const describeMissingFields = (invalidRows, labels = {}) => {
  const preview = invalidRows
    .slice(0, 3)
    .map(({ line, missingFields }) => `linha ${line} (${missingFields.map((name) => labels[name] ?? name).join(', ')})`)
    .join('; ');

  const remaining = invalidRows.length - 3;
  const suffix = remaining > 0 ? ` e mais ${remaining}` : '';

  return `Planilha incompleta: confira ${preview}${suffix}.`;
};

export const parseSheet = (arrayBuffer, layout) => {
  const { requiredHeaders, currencyHeaders, headerAliases, headerLabels = {}, keyHeader = 'produto' } = layout;

  let jsonData;

  try {
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
  } catch {
    return { rows: [], error: MESSAGES.unreadable };
  }

  if (!jsonData || jsonData.length === 0 || !jsonData[0]) {
    return { rows: [], error: MESSAGES.invalidHeaders };
  }

  const headers = readHeaders(jsonData[0]);
  const headerNames = headers.map((header) => header.name);

  const missingHeaders = requiredHeaders.filter((header) => !headerNames.includes(header));

  if (missingHeaders.length > 0) {
    const missing = missingHeaders.map((header) => headerLabels[header] ?? header).join(', ');

    return { rows: [], error: `${MESSAGES.invalidHeaders} Faltando: ${missing}.` };
  }

  const rows = [];
  const invalidRows = [];

  jsonData.slice(1).forEach((row, rowIndex) => {
    if (!row.some((cell) => !isEmpty(cell))) {
      return;
    }

    const parsed = {};

    headers.forEach(({ name, column }) => {
      const cell = row[column] ?? "";
      parsed[name] = currencyHeaders.includes(name) ? formatCurrency(cell) : cell;
    });

    if (isEmpty(parsed[keyHeader])) {
      return;
    }

    const missingFields = requiredHeaders.filter((header) => isEmpty(parsed[header]));

    if (missingFields.length > 0) {
      invalidRows.push({ line: rowIndex + 2, missingFields });
      return;
    }

    const named = {};

    Object.entries(parsed).forEach(([name, value]) => {
      named[headerAliases[name] ?? name] = value;
    });

    rows.push(named);
  });

  if (invalidRows.length > 0) {
    return { rows: [], error: describeMissingFields(invalidRows, headerLabels) };
  }

  if (rows.length === 0) {
    return { rows: [], error: MESSAGES.noValidRows };
  }

  return { rows, error: null };
};
