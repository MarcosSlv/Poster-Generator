// Formato de um modelo de cartaz. Cada modelo é um arquivo nesta pasta,
// registrado em ./index.ts. Veja ofertaLive.ts como exemplo completo.

export type FieldType = "text" | "price" | "measure";

export type TemplateField = {
  // Nome do campo no JSON enviado à API (ex.: "precoDe").
  name: string;
  // Rótulo mostrado no formulário (ex.: "Preço de").
  label: string;
  // Cabeçalho da coluna na planilha (ex.: "PrecoDe").
  column: string;
  type: FieldType;
  required?: boolean;
  // Vale para o lote inteiro (chamada, rodapé): o assistente pede uma vez só.
  shared?: boolean;
  // Usado quando o campo não vem na linha. Vazio ("") é respeitado: tira o texto do cartaz.
  default?: string;
  placeholder?: string;
  // Formulário: caixa de várias linhas (Enter vira quebra de linha no cartaz).
  multiline?: boolean;
  // Formulário: ocupa a linha toda ou meia linha. Padrão: texto inteiro, o resto meia.
  layout?: "full" | "half";
  // Formulário: avisa na hora quando este preço não é maior que o do campo indicado
  // (ex.: Preço de > Preço por). A regra que vale na geração é a de `validate`.
  greaterThan?: string;
  // Explica o campo para o assistente de IA. Campos sem isto não são pedidos à IA.
  assistant?: string;
};

export type TemplateRow = Record<string, string>;

export type TextRun = { text: string; fontSize?: number };

export type TemplateElement = {
  // Só desenha quando este campo (ou valor calculado) estiver preenchido.
  when?: string;
  // Campo que o texto mostra: nomeia o erro quando o texto não cabe. Padrão: `when`.
  field?: string;
  text: (row: TemplateRow) => string | TextRun[];
  // Canto superior esquerdo da caixa de texto, em pontos (A4 = 595 x 842).
  x: number;
  y: number;
  // Largura da caixa. Sem ela, vai de x até a borda direita da página.
  width?: number;
  // Um tamanho fixo, ou uma lista do maior para o menor: usa o maior que couber
  // na largura, em até `maxLines` linhas (padrão 1) ou até `maxHeight` pontos de altura.
  // Em textos com trechos de tamanhos diferentes, a lista vale como escala:
  // o primeiro tamanho é 100%.
  fontSize: number | number[];
  maxLines?: number;
  maxHeight?: number;
  alignment?: "left" | "center" | "right";
  characterSpacing?: number;
};

export type PosterTemplate = {
  id: string;
  label: string;
  description: string;
  fields: TemplateField[];
  // Valores calculados a partir da linha já normalizada (ex.: percentual de economia).
  derive?: (row: TemplateRow) => TemplateRow;
  // Regra extra da linha. Devolve a mensagem de erro, ou null se estiver tudo certo.
  validate?: (row: TemplateRow) => string | null;
  // Linhas de exemplo da planilha modelo.
  example: TemplateRow[];
  elements: TemplateElement[];
  // Instruções gerais para o assistente de IA, além das de cada campo,
  // e um exemplo de entrada e saída. Sem isto, o modelo não aparece no assistente.
  assistant?: {
    instructions: string;
    example?: { input: string; output: TemplateRow[] };
    // Orientação para a pessoa, mostrada com a entrada do exemplo em "Veja a amostra".
    pasteHint?: string;
  };
};

export type PublicTemplate = Pick<PosterTemplate, "id" | "label" | "description" | "example"> & {
  fields: Omit<TemplateField, "assistant">[];
  // Se o modelo pode ser escolhido no assistente de IA.
  assistant: boolean;
  // Amostra de como colar a lista no assistente: a entrada do exemplo e a orientação.
  assistantSample?: { text: string; hint?: string };
};

export const defineTemplate = (template: PosterTemplate): PosterTemplate => template;

export const toPublicTemplate = ({ id, label, description, fields, example, assistant }: PosterTemplate): PublicTemplate => ({
  id,
  label,
  description,
  example,
  assistant: Boolean(assistant),
  ...(assistant?.example && {
    assistantSample: { text: assistant.example.input, hint: assistant.pasteHint }
  }),
  fields: fields.map(({ assistant: _assistant, ...field }) => field)
});
