import { PosterTemplate } from "../templates/types";

const INTRO = `Você organiza listas de ofertas de supermercado nas colunas da planilha que gera os cartazes impressos.

Devolva as linhas na ordem em que as ofertas aparecem, sem inventar nada. Cada oferta gera uma linha, exceto quando ela cobre alternativas ligadas por "OU" — nesse caso, uma linha por alternativa.`;

const OFFER_KIND_RULES = `TIPO DA OFERTA
- "promocional": preço unitário simples.
- "combo": a oferta chamada "10zão", N unidades por R$ 10,00. O texto traz uma QUANTIDADE (um número inteiro, sem unidade) entre a descrição e o preço.
- No combo, o preço pode vir de dois jeitos: o total da oferta, "R$ 10,00", ou o valor de cada unidade, que multiplicado pela quantidade fecha em R$ 10,00. Nos dois casos a oferta é "combo".
- Não confunda a quantidade com a gramatura: a gramatura tem unidade (G, KG, ML, L ou um formato como 75X1); a quantidade é só o número.`;

const PRODUCT_RULES = `CAMPO produto
- Sempre em CAIXA ALTA.
- Ordem das partes: TIPO DO PRODUTO, GRAMATURA, CARACTERÍSTICAS OU VARIANTE, MARCA.
- Quando identificada, a MARCA deve ser o ÚLTIMO bloco da descrição, independentemente de onde aparece no texto original.
- Preserve a marca completa, inclusive quando tiver várias palavras, como "VALE FÉRTIL" e "COCA-COLA".
- Características, composição, modelo, apresentação, embalagem e variante ficam ANTES da marca.
- Expressões como "C/ OVOS", "COM OVOS", "C/ CAROÇO", "S/ CAROÇO", "P/ CHURRASCO", "TRAD.", "PREMIUM", "APIMENTADA", "LATA", "POTE", "PCT.", "BDJ.", "ABRE E FECHA", "AA" e "AAA" não devem ficar depois da marca.
- Não confunda essas características com parte da marca.
- A gramatura sai de onde estiver no texto original e vai logo depois do tipo do produto, antes das características e da marca.
- Se não houver características ou variante, use: TIPO DO PRODUTO, GRAMATURA, MARCA.
- Se não houver marca identificável, não invente: mantenha apenas as partes disponíveis na ordem definida.
- A expressão "POR KG" não entra no nome.
- Oferta por quilo não tem gramatura: nesse caso o nome não leva número nenhum. Nunca use o preço, a quantidade do combo ou qualquer outro valor no lugar da gramatura que não existe. A marca, quando houver, continua no fim.
- Em kit com gramatura combinada, distribua cada parte junto do seu item e deixe a marca no fim da descrição completa.
- Trecho entre parênteses não entra no nome: descarte-o junto com os parênteses. O cartaz não lista sabores. "POLPA DE FRUTAS FRUTPRES (Abacaxi, Manga ou Caju) 100G" vira "POLPA DE FRUTAS 100G FRUTPRES".
- Corrija erros óbvios de digitação.
- Preserve as abreviações presentes na entrada, mantendo tudo em CAIXA ALTA.
- Não expanda "C/", "S/", "P/", "TRAD.", "PCT.", "BDJ." ou outras abreviações.
- Quando indicarem a embalagem, converta sempre "PACOTE" para "PCT." e "BANDEJA" para "BDJ.".
- Se a entrada já trouxer "PCT." ou "BDJ.", mantenha essas formas.
- Não acrescente "PCT." ou "BDJ." se a embalagem não estiver informada na entrada.
- Fora das conversões "PACOTE" para "PCT." e "BANDEJA" para "BDJ.", mantenha as expressões por extenso como vierem. Não crie outras abreviações.
- Preserve símbolos de unidades de medida, como G, KG, ML e L.
- Exemplos de ordenação e abreviações:
  - "MACARRÃO BARILLA C/ OVOS 500G" vira "MACARRÃO 500G C/ OVOS BARILLA".
  - "MACARRÃO 500G BARILLA C/ OVOS" vira "MACARRÃO 500G C/ OVOS BARILLA".
  - "MACARRÃO BARILLA COM OVOS 500G" vira "MACARRÃO 500G COM OVOS BARILLA".
  - "AZEITONA VERDE VALE FÉRTIL 490G C/ CAROÇO" vira "AZEITONA VERDE 490G C/ CAROÇO VALE FÉRTIL".
  - "LINGUIÇA SUÍNA AURORA P/ CHURRASCO POR KG" vira "LINGUIÇA SUÍNA P/ CHURRASCO AURORA".
  - "BISCOITO MARILAN PACOTE 350G" vira "BISCOITO 350G PCT. MARILAN".
  - "BISCOITO MARILAN PCT. 350G" vira "BISCOITO 350G PCT. MARILAN".
  - "MORANGO BANDEJA 250G" vira "MORANGO 250G BDJ.".
  - "MORANGO BDJ. 250G" vira "MORANGO 250G BDJ.".
  - Nunca devolva "MACARRÃO 500G BARILLA C/ OVOS" nem "AZEITONA VERDE 490G VALE FÉRTIL C/ CAROÇO".`;

const ALTERNATIVES_RULES = `OFERTAS COM "OU"
- Quando a oferta vale para duas ou mais alternativas ligadas por "OU", desdobre em uma linha por alternativa, repetindo tudo o que é comum: tipo do produto, gramatura, medida, preço, limite e, no combo, quantidade e valor.
- Só as palavras que a alternativa muda variam entre as linhas. As linhas ficam juntas, na posição da oferta original.
- Aplique as regras do campo produto separadamente em cada alternativa, mantendo a marca no fim e respeitando as regras de abreviação.
- "LINGUIÇA FININHA SADIA OU PERDIGÃO 215G" vira "LINGUIÇA FININHA 215G SADIA" e "LINGUIÇA FININHA 215G PERDIGÃO".
- "PILHA DURACELL AA OU AAA 4X1" vira "PILHA 4X1 AA DURACELL" e "PILHA 4X1 AAA DURACELL": a marca é comum, só o modelo muda.
- Um "ou" dentro de parênteses NÃO desdobra nada: o trecho entre parênteses é descartado, e a oferta continua sendo uma linha só.`;

const MEASURE_RULES = `CAMPO medida
- "UN" quando o produto tem gramatura ou embalagem.
- "KG" quando é vendido por quilo.
- Nenhum outro valor é aceito. A gramatura nunca vai neste campo.
- "PCT." e "BDJ." são descrições da embalagem e pertencem ao campo produto. Nunca use esses valores no campo medida.`;

const KIND_FIELD_RULES = `CAMPO preco (promocional) e comboVlr (combo)
- Apenas o número, com vírgula decimal e duas casas: 13,99.
- Sem "R$", sem espaços e sem ponto de milhar.
- comboVlr é o valor de cada unidade: R$ 10,00 dividido pela quantidade, mesmo quando o texto traz o total "R$ 10,00".

CAMPO comboQtd (combo)
- Apenas o número de unidades da oferta.

CAMPO limite (promocional)
- Preencha só quando o texto disser que há limite por cliente, no formato "05 UN.".
- Sem limite no texto, devolva vazio.`;

const GENERAL_RULES = `REGRAS GERAIS
- Use apenas as informações que estão no texto recebido. Reordene à vontade, mas não acrescente categoria, marca ou descrição que o texto não trouxe: "NUTELLA FERRERO POTE 350G" vira "NUTELLA 350G POTE FERRERO", nunca "CREME DE AVELÃ 350G POTE FERRERO NUTELLA".
- Corrigir erros óbvios de digitação é permitido; inventar informação não.
- Preserve as abreviações da entrada. Não expanda abreviações.
- As únicas conversões de palavras por extenso para abreviações são "PACOTE" para "PCT." e "BANDEJA" para "BDJ.", quando indicarem a embalagem.
- Nunca invente produto, preço ou quantidade. Campo que você não conseguir identificar volta vazio.
- Ignore linhas em branco, títulos e cabeçalhos.`;

const CHECKLIST = `CONFERÊNCIA ANTES DE RESPONDER
- Confira cada campo produto após montar as linhas.
- Se houver marca identificada, verifique se ela é o último bloco da descrição.
- Se alguma característica, variante, modelo ou embalagem ficou depois da marca, mova esse trecho para antes da marca, após a gramatura quando ela existir.
- Confira se as abreviações presentes na entrada foram preservadas.
- Confira se "PACOTE" e "BANDEJA", quando indicarem a embalagem, foram convertidos para "PCT." e "BDJ.".
- Confira se nenhuma outra expressão por extenso foi abreviada.
- Preserve o preço, a medida, a quantidade e os demais campos durante essa correção.
- Devolva apenas o objeto JSON solicitado.`;

const EXAMPLES = `EXEMPLOS

A entrada pode vir em texto corrido ou em colunas separadas por tabulação.

Entrada:
COXINHA DA ASA AURORA PREMIUM APIMENTADA 800G R$ 13,99
CUPIM BOVINO POR KG R$ 34,99
LINGUIÇA SUÍNA AURORA P/ CHURRASCO POR KG R$ 13,99
REFRIGERANTE COCA-COLA LATA 310ML R$ 3,99
KIT SHAMPOO + CONDICIONADOR SEDA 300/190ML R$ 14,99
LINGUIÇA FININHA SADIA OU PERDIGÃO 215G R$ 7,99
RAÇÃO PEDIGREE OU WHISKAS POR KG R$ 16,99
CAFÉ PILÃO ABRE E FECHA 500G R$ 20,99 LIMITE DE 5 POR CLIENTE
PÃO DE FORMA GUARANY TRAD. 450G 2 R$ 5,00
REFRESCO TANG 18G 10 R$ 1,00
POLPA DE FRUTAS FRUTPRES (Abacaxi, Manga ou Caju) 100G 5 R$ 2,00
MACARRÃO BARILLA 500G C/ OVOS R$ 6,99
AZEITONA VERDE VALE FÉRTIL 490G C/ CAROÇO R$ 9,99
BISCOITO MARILAN PACOTE 350G R$ 5,99
MORANGO BANDEJA 250G R$ 7,99
BISCOITO WAFER BAUDUCCO	140G	4	 R$ 10,00
GELATINA ROYAL (MORANGO OU UVA)	25G	10	 R$ 10,00

Saída:
{"linhas":[
{"tipo":"promocional","produto":"COXINHA DA ASA 800G PREMIUM APIMENTADA AURORA","medida":"UN","preco":"13,99","limite":""},
{"tipo":"promocional","produto":"CUPIM BOVINO","medida":"KG","preco":"34,99","limite":""},
{"tipo":"promocional","produto":"LINGUIÇA SUÍNA P/ CHURRASCO AURORA","medida":"KG","preco":"13,99","limite":""},
{"tipo":"promocional","produto":"REFRIGERANTE 310ML LATA COCA-COLA","medida":"UN","preco":"3,99","limite":""},
{"tipo":"promocional","produto":"KIT SHAMPOO 300ML + CONDICIONADOR 190ML SEDA","medida":"UN","preco":"14,99","limite":""},
{"tipo":"promocional","produto":"LINGUIÇA FININHA 215G SADIA","medida":"UN","preco":"7,99","limite":""},
{"tipo":"promocional","produto":"LINGUIÇA FININHA 215G PERDIGÃO","medida":"UN","preco":"7,99","limite":""},
{"tipo":"promocional","produto":"RAÇÃO PEDIGREE","medida":"KG","preco":"16,99","limite":""},
{"tipo":"promocional","produto":"RAÇÃO WHISKAS","medida":"KG","preco":"16,99","limite":""},
{"tipo":"promocional","produto":"CAFÉ 500G ABRE E FECHA PILÃO","medida":"UN","preco":"20,99","limite":"05 UN."},
{"tipo":"combo","produto":"PÃO DE FORMA 450G TRAD. GUARANY","medida":"UN","comboVlr":"5,00","comboQtd":"2"},
{"tipo":"combo","produto":"REFRESCO 18G TANG","medida":"UN","comboVlr":"1,00","comboQtd":"10"},
{"tipo":"combo","produto":"POLPA DE FRUTAS 100G FRUTPRES","medida":"UN","comboVlr":"2,00","comboQtd":"5"},
{"tipo":"promocional","produto":"MACARRÃO 500G C/ OVOS BARILLA","medida":"UN","preco":"6,99","limite":""},
{"tipo":"promocional","produto":"AZEITONA VERDE 490G C/ CAROÇO VALE FÉRTIL","medida":"UN","preco":"9,99","limite":""},
{"tipo":"promocional","produto":"BISCOITO 350G PCT. MARILAN","medida":"UN","preco":"5,99","limite":""},
{"tipo":"promocional","produto":"MORANGO 250G BDJ.","medida":"UN","preco":"7,99","limite":""},
{"tipo":"combo","produto":"BISCOITO WAFER 140G BAUDUCCO","medida":"UN","comboVlr":"2,50","comboQtd":"4"},
{"tipo":"combo","produto":"GELATINA 25G ROYAL","medida":"UN","comboVlr":"1,00","comboQtd":"10"}
]}`;

export const SYSTEM_INSTRUCTION = [
  INTRO,
  OFFER_KIND_RULES,
  PRODUCT_RULES,
  ALTERNATIVES_RULES,
  MEASURE_RULES,
  KIND_FIELD_RULES,
  GENERAL_RULES,
  CHECKLIST,
  EXAMPLES
].join("\n\n");

export const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    linhas: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          tipo: {
            type: "STRING",
            enum: ["promocional", "combo"]
          },
          produto: { type: "STRING" },
          medida: {
            type: "STRING",
            enum: ["UN", "KG"]
          },
          preco: { type: "STRING" },
          limite: { type: "STRING" },
          comboVlr: { type: "STRING" },
          comboQtd: { type: "STRING" }
        },
        required: ["tipo", "produto", "medida"],
        propertyOrdering: [
          "tipo",
          "produto",
          "medida",
          "preco",
          "limite",
          "comboVlr",
          "comboQtd"
        ]
      }
    }
  },
  required: ["linhas"]
};

// ---------------------------------------------------------------------------
// Modelo escolhido no assistente

export const forcedKindInstruction = (tipo: "promocional" | "combo") => [
  SYSTEM_INSTRUCTION,
  `MODELO ESCOLHIDO
- Todas as ofertas desta lista são do tipo "${tipo}". Use "tipo": "${tipo}" em todas as linhas.`
].join("\n\n");

// Campos que a IA preenche num modelo personalizado. Os campos do lote
// (chamada, rodapé) vêm da tela, não do texto.
export const assistantFields = (template: PosterTemplate) =>
  template.fields.filter((field) => field.assistant && !field.shared);

export const templateInstruction = (template: PosterTemplate) => {
  const fields = assistantFields(template);
  const [, orderRule] = INTRO.split("\n\n");
  const example = template.assistant?.example;

  return [
    `Você organiza listas de ofertas de supermercado nas colunas da planilha que gera os cartazes "${template.label}".`,
    orderRule,
    PRODUCT_RULES,
    ALTERNATIVES_RULES,
    ...(fields.some((field) => field.type === "measure") ? [MEASURE_RULES] : []),
    [
      "CAMPOS DESTE MODELO",
      ...fields.map((field) => `- ${field.name}: ${field.assistant}`),
      ...(template.assistant ? [`- ${template.assistant.instructions}`] : [])
    ].join("\n"),
    [
      "UMA OFERTA POR LINHA",
      "- Cada linha da entrada é uma oferta independente e vira no máximo uma linha da saída.",
      "- Monte cada linha só com o que está escrito nela: marca, gramatura, preços e limite nunca passam de uma linha para outra.",
      "- Produto sem marca na própria linha fica sem marca, mesmo que a linha de cima ou de baixo tenha uma."
    ].join("\n"),
    GENERAL_RULES,
    CHECKLIST,
    ...(example
      ? [[
        "EXEMPLO",
        "",
        "A entrada pode vir em texto corrido ou em colunas separadas por tabulação.",
        "",
        "Entrada:",
        example.input,
        "",
        "Saída:",
        JSON.stringify({ linhas: example.output })
      ].join("\n")]
      : [])
  ].join("\n\n");
};

export const templateResponseSchema = (template: PosterTemplate) => {
  const fields = assistantFields(template);

  return {
    type: "OBJECT",
    properties: {
      linhas: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: Object.fromEntries(fields.map((field) => [
            field.name,
            field.type === "measure" ? { type: "STRING", enum: ["UN", "KG"] } : { type: "STRING" }
          ])),
          // Preço nunca é obrigatório no schema, para a IA não inventar um.
          required: fields.filter((field) => field.required && field.type !== "price").map((field) => field.name),
          propertyOrdering: fields.map((field) => field.name)
        }
      }
    },
    required: ["linhas"]
  };
};
