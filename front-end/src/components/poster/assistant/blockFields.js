// Campos editáveis de cada bloco do assistente e as regras de cada um,
// as mesmas dos formulários individuais.

import { posterService } from "../../../services/posterService";
import { templateService } from "../../../services/templateService";
import { comboUnitPrice, formatPrice, priceProblem } from "../../../services/price";
import { SHEET_LAYOUTS, templateSheetLayout } from "../../../services/sheetParser";
import { MEASURES, comparisonProblem } from "../template/templateFields";

const QUANTITY_PATTERN = /^\d+$/;

const BUILT_IN_BLOCKS = {
  promocional: {
    titulo: "Padrão",
    fileName: "cartazes-padrao.xlsx",
    layout: SHEET_LAYOUTS.standard,
    hasSize: true,
    fields: [
      { name: "produto", label: "Produto", type: "text", required: true },
      { name: "preco", label: "Preço", type: "price", required: true },
      { name: "medida", label: "Medida", type: "measure", required: true },
      { name: "limite", label: "Limite", type: "text" }
    ],
    generate: (sheet, size) => {
      const payload = { tamanho: size, sheet };
      return size === "cartaz-pequeno"
        ? posterService.generateSmallPoster(payload)
        : posterService.generateBigPoster(payload);
    }
  },
  combo: {
    titulo: "10zão",
    fileName: "cartazes-combo.xlsx",
    layout: SHEET_LAYOUTS.combo,
    fields: [
      { name: "produto", label: "Produto", type: "text", required: true },
      { name: "comboQtd", label: "Qtd.", type: "quantity", required: true },
      // Calculado (R$ 10,00 ÷ quantidade): aparece, mas não se edita.
      { name: "comboVlr", label: "Preço de cada", type: "computed", compute: (row) => comboUnitPrice(row.comboQtd) },
      { name: "medida", label: "Medida", type: "measure", required: true }
    ],
    generate: (sheet) => posterService.generateComboPoster({ sheet })
  }
};

// Bloco de um modelo personalizado. Campos do lote (chamada, rodapé) ficam fora
// da tabela: vêm dos campos acima da lista, com o valor de lá na hora de criar.
const templateBlock = (template) => ({
  titulo: template.label,
  fileName: `cartazes-${template.id}.xlsx`,
  layout: templateSheetLayout(template),
  fields: template.fields.filter((field) => !field.shared),
  sharedFields: template.fields.filter((field) => field.shared),
  generate: (sheet) => templateService.generate(template.id, sheet)
});

export const blockFor = (tipo, templates) => {
  if (BUILT_IN_BLOCKS[tipo]) {
    return BUILT_IN_BLOCKS[tipo];
  }

  const template = templates.find((item) => item.id === tipo);

  return template ? templateBlock(template) : null;
};

const isBlank = (value) => String(value ?? "").trim() === "";

// Problemas de uma linha, por campo: { preco: "Use o formato 2,50 ou 2.50" }.
export const rowProblems = (fields, row) => {
  const problems = {};

  fields.forEach((field) => {
    const value = String(row[field.name] ?? "").trim();

    if (isBlank(value)) {
      if (field.required) {
        problems[field.name] = "Obrigatório";
      }
      return;
    }

    if (field.type === "price" && priceProblem(value)) {
      problems[field.name] = priceProblem(value);
    }

    if (field.type === "quantity" && (!QUANTITY_PATTERN.test(value) || Number(value) <= 0)) {
      problems[field.name] = "Só números, maior que 0";
    }

    if (field.type === "measure" && !MEASURES.includes(value.toUpperCase())) {
      problems[field.name] = "Use UN ou KG";
    }

    const comparison = comparisonProblem(field, row, fields);

    if (comparison && !problems[field.name]) {
      problems[field.name] = comparison;
    }
  });

  return problems;
};

// Linha como a API espera: preços com vírgula e duas casas, quantidade com dois dígitos.
export const prepareRow = (fields, row) => {
  const prepared = { ...row };

  fields.forEach((field) => {
    const value = String(row[field.name] ?? "").trim();

    if (field.type === "computed") {
      prepared[field.name] = field.compute(row);
    } else if (field.type === "price") {
      prepared[field.name] = formatPrice(value);
    } else if (field.type === "quantity") {
      prepared[field.name] = value.padStart(2, "0");
    } else if (field.type === "measure") {
      prepared[field.name] = value.toUpperCase();
    } else {
      prepared[field.name] = value;
    }
  });

  return prepared;
};
