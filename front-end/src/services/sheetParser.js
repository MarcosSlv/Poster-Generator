import XLSX from 'xlsx-js-style';

import { PRICE_FORMAT_MESSAGE, comboUnitPrice, priceProblem, priceSuggestion } from './price';
import { MEASURES, comparisonProblem } from '../components/poster/template/templateFields';

export const SHEET_LAYOUTS = {
  standard: {
    requiredHeaders: ["produto", "medida", "preco"],
    currencyHeaders: ["preco"],
    measureHeaders: ["medida"],
    headerAliases: {},
    headerLabels: { produto: "Produto", medida: "Medida", preco: "Preco", limite: "Limite" },
    columns: ["produto", "medida", "preco", "limite"],
    columnLabels: ["Produto", "Medida", "Preco", "Limite"]
  },
  // A coluna Combovlr não é mais lida: o preço de cada sai da quantidade.
  combo: {
    requiredHeaders: ["produto", "medida", "comboqtd"],
    currencyHeaders: [],
    measureHeaders: ["medida"],
    headerAliases: { combovlr: "comboVlr", comboqtd: "comboQtd" },
    derive: (row) => ({ comboVlr: comboUnitPrice(row.comboQtd) }),
    // Quantidade que não dá para dividir (texto, 0, 1,5): a linha não passa.
    cellProblems: (row) => (comboUnitPrice(row.comboQtd) === '' ? { comboQtd: 'Use um número inteiro maior que 0' } : {}),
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
    measureHeaders: template.fields.filter((field) => field.type === 'measure').map(header),
    // As mesmas regras entre campos do formulário (ex.: Preço de maior que Preço por).
    cellProblems: (row) => Object.fromEntries(template.fields
      .map((field) => [field.name, comparisonProblem(field, row, template.fields)])
      .filter(([, problem]) => problem)),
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
  invalidHeaders: "A primeira linha da planilha não tem os nomes das colunas. Baixe o modelo para conferir.",
  noValidRows: "A planilha não tem produtos: preencha as linhas abaixo dos nomes das colunas.",
  unreadable: "Não foi possível ler o arquivo. Use uma planilha do Excel (.xlsx ou .xls)."
};

const missingColumnsMessage = (missing) => (missing.length === 1
  ? `Falta a coluna ${missing[0]} na primeira linha da planilha. Baixe o modelo para conferir os nomes.`
  : `Faltam as colunas ${missing.slice(0, -1).join(", ")} e ${missing.at(-1)} na primeira linha da planilha. Baixe o modelo para conferir os nomes.`);

// O servidor numera os cartazes enviados ("cartaz 3"); a prévia mostra a linha do Excel.
// Só as linhas válidas são enviadas, então o cartaz N é a N-ésima linha válida.
export const withSheetLines = (message, lines) => {
  const validLines = lines.filter((line) => line.valid);

  return message.replace(/\bcartaz (\d+)/g, (match, number) => {
    const line = validLines[Number(number) - 1];

    return line ? `linha ${line.line}` : match;
  });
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

export const SHEET_PROBLEMS = {
  empty: 'Em branco',
  price: 'Ilegível, use 2,50',
  measure: 'Use UN ou KG',
  allInvalid: 'Nenhuma linha pode virar cartaz: corrija as linhas marcadas.'
};

// Célula de preço como foi lida: número do Excel ou texto digitado.
// Número do Excel já vem lido; só o texto pode ser ilegível ("dez reais").
const readPriceCell = (cell) => {
  if (typeof cell === 'number') {
    return {
      problem: cell > 0 ? null : 'O preço precisa ser maior que 0',
      suggestion: Number.isInteger(cell) ? priceSuggestion(String(cell)) : null
    };
  }

  return { problem: priceProblem(cell), suggestion: priceSuggestion(cell) };
};

// "un", " Kg " → "UN", "KG". Outro valor fica como veio (e vira problema).
const readMeasureCell = (cell) => {
  const value = String(cell ?? '').trim().toUpperCase();

  return MEASURES.includes(value) ? value : String(cell ?? '').trim();
};

// Lê a planilha linha a linha. Cada linha volta com os seus problemas e avisos:
// as válidas viram cartaz, as com problema aparecem marcadas na prévia e ficam de fora.
// Retorna { rows, lines, error }:
// - rows: linhas válidas, prontas para a API;
// - lines: todas as linhas lidas, { line, values, problems, warnings, valid },
//   com problems e warnings por campo (nome da API);
// - error: problema da planilha inteira (arquivo, cabeçalhos, nenhuma linha).
export const parseSheet = (arrayBuffer, layout) => {
  const {
    requiredHeaders, currencyHeaders, measureHeaders = [], headerAliases, headerLabels = {},
    keyHeader = 'produto', derive, cellProblems
  } = layout;

  let jsonData;

  try {
    // raw: em CSV, as células ficam como texto ("1.299", "2,50", "02"), lidas pelas
    // mesmas regras do formulário. Em .xlsx, os números já vêm do próprio Excel.
    const workbook = XLSX.read(arrayBuffer, { type: 'array', raw: true });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, blankrows: true });
  } catch {
    return { rows: [], lines: [], error: MESSAGES.unreadable };
  }

  if (!jsonData || jsonData.length === 0 || !jsonData[0]) {
    return { rows: [], lines: [], error: MESSAGES.invalidHeaders };
  }

  const headers = readHeaders(jsonData[0]);
  const headerNames = headers.map((header) => header.name);

  const missingHeaders = requiredHeaders.filter((header) => !headerNames.includes(header));

  if (missingHeaders.length > 0) {
    const missing = missingHeaders.map((header) => headerLabels[header] ?? header);

    return { rows: [], lines: [], error: missingColumnsMessage(missing) };
  }

  const fieldName = (header) => headerAliases[header] ?? header;
  const lines = [];

  jsonData.slice(1).forEach((row, rowIndex) => {
    if (!row || !row.some((cell) => !isEmpty(cell))) {
      return;
    }

    const keyColumn = headers.find((header) => header.name === keyHeader);

    // Linha sem produto é resto de planilha (total, observação): é ignorada.
    if (!keyColumn || isEmpty(row[keyColumn.column])) {
      return;
    }

    const values = {};
    const problems = {};
    const warnings = {};

    headers.forEach(({ name, column }) => {
      const cell = row[column] ?? '';
      const field = fieldName(name);

      if (currencyHeaders.includes(name)) {
        values[field] = formatCurrency(cell);

        if (!isEmpty(cell)) {
          const { problem, suggestion } = readPriceCell(cell);

          if (problem) {
            values[field] = String(cell).trim();
            problems[field] = problem === PRICE_FORMAT_MESSAGE ? SHEET_PROBLEMS.price : problem;
          } else if (suggestion) {
            warnings[field] = suggestion;
          }
        }
      } else if (measureHeaders.includes(name)) {
        values[field] = readMeasureCell(cell);

        if (!isEmpty(cell) && !MEASURES.includes(values[field])) {
          problems[field] = SHEET_PROBLEMS.measure;
        }
      } else {
        values[field] = typeof cell === 'string' ? cell.trim() : cell;
      }
    });

    requiredHeaders.forEach((header) => {
      if (isEmpty(values[fieldName(header)])) {
        problems[fieldName(header)] = SHEET_PROBLEMS.empty;
      }
    });

    Object.entries(cellProblems?.(values) ?? {}).forEach(([field, problem]) => {
      problems[field] ??= problem;
    });

    Object.assign(values, derive?.(values) ?? {});

    lines.push({ line: rowIndex + 2, values, problems, warnings, valid: Object.keys(problems).length === 0 });
  });

  if (lines.length === 0) {
    return { rows: [], lines: [], error: MESSAGES.noValidRows };
  }

  const rows = lines.filter((line) => line.valid).map((line) => line.values);

  return { rows, lines, error: rows.length === 0 ? SHEET_PROBLEMS.allInvalid : null };
};
