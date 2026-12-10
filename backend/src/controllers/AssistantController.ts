import { Request, Response } from "express";

import { AssistantMode, formatSheetService, formatTemplateSheetService } from "../services/FormatSheetService";
import { getTemplate } from "../templates";
import {
  GeminiNotConfiguredError,
  GeminiRateLimitError,
  GeminiRequestError,
  isGeminiConfigured
} from "../services/geminiClient";

export const MAX_INPUT_LENGTH = 5000;

const NOT_CONFIGURED_MESSAGE = "O assistente não está configurado neste servidor.";

const BUILT_IN_MODES = ["auto", "promocional", "combo"];
const MAX_FIXO_LENGTH = 100;

// Valores do lote (chamada, rodapé) digitados na tela do assistente.
// Só textos: o que não for texto fica de fora e o modelo usa o padrão.
const readFixos = (value: unknown): Record<string, string> => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter((entry): entry is [string, string] => typeof entry[1] === "string")
      .map(([name, text]) => [name, text.slice(0, MAX_FIXO_LENGTH)])
  );
};

export const formatSheet = async (req: Request, res: Response) => {
  const texto = typeof req.body.texto === "string" ? req.body.texto.trim() : "";

  if (texto === "") {
    return res.status(400).json({
      status: "Fail",
      message: "Cole a lista de ofertas antes de formatar."
    });
  }

  if (texto.length > MAX_INPUT_LENGTH) {
    return res.status(400).json({
      status: "Fail",
      message: `A lista passou de ${MAX_INPUT_LENGTH} caracteres. Envie em partes.`
    });
  }

  const modelo = typeof req.body.modelo === "string" && req.body.modelo !== "" ? req.body.modelo : "auto";
  const template = BUILT_IN_MODES.includes(modelo) ? undefined : getTemplate(modelo);

  if (!BUILT_IN_MODES.includes(modelo) && !template?.assistant) {
    return res.status(400).json({
      status: "Fail",
      message: "Modelo de cartaz não encontrado para o assistente."
    });
  }

  if (!isGeminiConfigured()) {
    return res.status(503).json({
      status: "Fail",
      message: NOT_CONFIGURED_MESSAGE
    });
  }

  try {
    const { blocos, avisos } = template
      ? await formatTemplateSheetService(texto, template, readFixos(req.body.fixos))
      : await formatSheetService(texto, modelo as AssistantMode);

    return res.status(200).json({
      status: "Success",
      blocos,
      avisos
    });
  } catch (e) {
    if (e instanceof GeminiNotConfiguredError) {
      return res.status(503).json({ status: "Fail", message: NOT_CONFIGURED_MESSAGE });
    }

    if (e instanceof GeminiRateLimitError) {
      return res.status(429).json({ status: "Fail", message: e.message });
    }

    if (e instanceof GeminiRequestError) {
      return res.status(502).json({ status: "Fail", message: e.message });
    }

    console.error("Erro ao formatar a lista:", e);

    return res.status(500).json({
      status: "Error",
      message: "Não foi possível formatar a lista. Tente novamente."
    });
  }
};
