// Amostras de como colar a lista no assistente, uma por modelo.
// Linhas com tabulação são as copiadas de uma planilha: aparecem como tabela na ajuda.

const STANDARD_SAMPLE = {
  title: "Padrão",
  hint: "Produto, gramatura e preço em cada linha. Para produto vendido por quilo, escreva POR KG. O limite por cliente é opcional.",
  text: [
    "COXINHA DA ASA AURORA PREMIUM APIMENTADA 800G R$ 13,99",
    "CUPIM BOVINO POR KG R$ 34,99",
    "CAFÉ PILÃO ABRE E FECHA 500G R$ 20,99 LIMITE DE 5 POR CLIENTE"
  ].join("\n")
};

const COMBO_SAMPLE = {
  title: "10zão",
  hint: "Copie as quatro colunas da planilha e cole direto, sem o cabeçalho. A quantidade é só o número, e o preço é o total de R$ 10,00.",
  columns: ["Produto", "Gramatura", "Qtd.", "Preço"],
  text: [
    "BISCOITO WAFER BAUDUCCO\t140G\t4\tR$ 10,00",
    "GELATINA ROYAL (MORANGO OU UVA)\t25G\t10\tR$ 10,00",
    "DETERGENTE MINUANO\t500ML\t4\tR$ 10,00"
  ].join("\n")
};

const BUILT_IN_SAMPLES = {
  auto: [STANDARD_SAMPLE, COMBO_SAMPLE],
  promocional: [STANDARD_SAMPLE],
  combo: [COMBO_SAMPLE]
};

// Servidor sem a amostra do modelo: monta uma com as linhas de exemplo (produto e preços).
const sampleFromExample = (template) =>
  (template.example ?? [])
    .map((row) => [
      row.produto,
      ...template.fields.filter((field) => field.type === "price" && row[field.name]).map((field) => `R$ ${row[field.name]}`)
    ].join(" "))
    .join("\n");

export const samplesFor = (modelo, template) => {
  if (!template) {
    return BUILT_IN_SAMPLES[modelo] ?? BUILT_IN_SAMPLES.auto;
  }

  return [{
    title: template.label,
    hint: template.assistantSample?.hint,
    text: template.assistantSample?.text ?? sampleFromExample(template)
  }];
};

export const samplePlaceholder = (samples) => samples.map((sample) => sample.text).join("\n");
