// Amostras de como colar a lista no assistente, uma por formato de lista.
// Com `columns`, as células vêm separadas por tabulação, como as copiadas de uma
// planilha, e a ajuda mostra a tabela com o cabeçalho.

const STANDARD_SAMPLE = {
  title: "Padrão",
  hint: "Copie as colunas da planilha e cole direto, sem o cabeçalho. Para produto vendido por quilo, escreva POR KG na gramatura. O limite por cliente é opcional.",
  columns: ["Produto", "Gramatura", "Preço", "Limite"],
  text: [
    "COXINHA DA ASA AURORA PREMIUM APIMENTADA\t800G\tR$ 13,99",
    "CUPIM BOVINO\tPOR KG\tR$ 34,99",
    "CAFÉ PILÃO ABRE E FECHA\t500G\tR$ 20,99\tLIMITE DE 5"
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

// Modelo sem amostra própria (ex.: Dia C) é colado como o padrão.
const templateSample = (template) => ({
  ...(template.assistantSample ?? STANDARD_SAMPLE),
  title: template.label
});

export const samplesFor = (modelo, template) =>
  (template ? [templateSample(template)] : BUILT_IN_SAMPLES[modelo] ?? BUILT_IN_SAMPLES.auto);

// Só os modelos com formato próprio (ex.: Oferta da Live).
export const ownSamples = (templates) =>
  templates.filter((template) => template.assistantSample).map(templateSample);

export const samplePlaceholder = (samples) => samples.map((sample) => sample.text).join("\n");
