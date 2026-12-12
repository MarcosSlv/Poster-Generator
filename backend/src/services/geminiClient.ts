const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-flash-lite-latest";
const REQUEST_TIMEOUT_MS = 60000;
// Tempo total, com as novas tentativas, abaixo dos 90 s em que o front desiste
// (front-end/src/services/api.js): ninguém espera por uma resposta que não chega.
const TOTAL_DEADLINE_MS = 80000;
// Nova tentativa só se sobrar pelo menos este tempo para ela responder.
const MIN_ATTEMPT_MS = 10000;
// Sobrecarga do Google (503 "high demand") costuma passar em segundos: tenta de novo
// antes de desistir. Esperas entre as tentativas, em milissegundos.
const RETRY_DELAYS_MS = [1500, 4000];
const TRANSIENT_STATUS = new Set([500, 503]);
const OVERLOADED_MESSAGE = "O assistente do Google está sobrecarregado agora. Tente de novo em alguns instantes.";
const MAX_OUTPUT_TOKENS = 16384;

export class GeminiNotConfiguredError extends Error {
  constructor() {
    super("Assistente não configurado: defina GEMINI_API_KEY.");
    this.name = "GeminiNotConfiguredError";
  }
}

export class GeminiRateLimitError extends Error {
  constructor() {
    super("Assistente ocupado no momento. Tente novamente em instantes.");
    this.name = "GeminiRateLimitError";
  }
}

export class GeminiRequestError extends Error {
  constructor(detail: string) {
    super(detail);
    this.name = "GeminiRequestError";
  }
}

type GenerateJsonParams = {
  systemInstruction: string;
  userText: string;
  responseSchema: Record<string, unknown>;
};

type GeminiResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
  }>;
  promptFeedback?: { blockReason?: string };
};

const apiKey = () => (process.env.GEMINI_API_KEY ?? "").trim();

export const isGeminiConfigured = () => apiKey() !== "";

const model = () => (process.env.GEMINI_MODEL ?? "").trim() || DEFAULT_MODEL;

const extractText = (payload: GeminiResponse): string => {
  if (payload.promptFeedback?.blockReason) {
    throw new GeminiRequestError(`Conteúdo bloqueado pelo provedor: ${payload.promptFeedback.blockReason}`);
  }

  const candidate = payload.candidates?.[0];

  if (candidate?.finishReason === "MAX_TOKENS") {
    throw new GeminiRequestError("A lista é longa demais para uma resposta única.");
  }

  const text = candidate?.content?.parts?.[0]?.text;

  if (!text) {
    throw new GeminiRequestError("O provedor devolveu uma resposta vazia.");
  }

  return text;
};

// Um pedido ao Gemini, com o tempo máximo de resposta.
const requestOnce = async (key: string, body: string, timeoutMs: number): Promise<Response> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(`${ENDPOINT}/${model()}:generateContent`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key
      },
      body
    });
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") {
      throw new GeminiRequestError("O assistente demorou demais para responder.");
    }

    throw new GeminiRequestError("Não foi possível falar com o assistente.");
  } finally {
    clearTimeout(timer);
  }
};

export const generateJson = async <T>({ systemInstruction, userText, responseSchema }: GenerateJsonParams): Promise<T> => {
  const key = apiKey();

  if (key === "") {
    throw new GeminiNotConfiguredError();
  }

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [{ role: "user", parts: [{ text: userText }] }],
    generationConfig: {
      temperature: 0,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      responseMimeType: "application/json",
      responseSchema
    }
  });

  const deadline = Date.now() + TOTAL_DEADLINE_MS;
  const timeLeft = () => deadline - Date.now();

  let response = await requestOnce(key, body, Math.min(REQUEST_TIMEOUT_MS, timeLeft()));

  for (const delay of RETRY_DELAYS_MS) {
    if (!TRANSIENT_STATUS.has(response.status) || timeLeft() - delay < MIN_ATTEMPT_MS) {
      break;
    }

    console.warn("Gemini respondeu", response.status, `; nova tentativa em ${delay}ms`);
    await response.text().catch(() => "");
    await new Promise((resolve) => setTimeout(resolve, delay));
    response = await requestOnce(key, body, Math.min(REQUEST_TIMEOUT_MS, timeLeft()));
  }

  if (response.status === 429) {
    throw new GeminiRateLimitError();
  }

  if (!response.ok) {
    console.error("Gemini respondeu", response.status, await response.text().catch(() => ""));

    throw new GeminiRequestError(TRANSIENT_STATUS.has(response.status) ? OVERLOADED_MESSAGE : "O assistente respondeu com erro.");
  }

  const text = extractText((await response.json()) as GeminiResponse);

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new GeminiRequestError("O assistente devolveu um formato inesperado.");
  }
};
