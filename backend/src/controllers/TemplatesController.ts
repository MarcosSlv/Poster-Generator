import { Request, Response } from "express";

import { getTemplate, listTemplates } from "../templates";
import { toPublicTemplate } from "../templates/types";
import { generateTemplatePosters } from "../services/templateRenderer";
import { validateTemplateRows } from "../services/templateValidation";
import { buildPdfPath } from "./PostersController";

export const listPosterTemplates = (_req: Request, res: Response) =>
  res.status(200).json({
    status: "Success",
    templates: listTemplates().map(toPublicTemplate)
  });

export const generateCustomPoster = async (req: Request, res: Response) => {
  const template = getTemplate(req.params.id);

  if (!template) {
    return res.status(404).json({
      status: "Fail",
      message: "Modelo de cartaz não encontrado."
    });
  }

  const validation = validateTemplateRows(template, req.body.sheet);

  if (!validation.ok) {
    return res.status(400).json({
      status: "Fail",
      message: validation.message
    });
  }

  try {
    const { pdfFileName, pdfFilePath } = buildPdfPath();

    await generateTemplatePosters(template, validation.rows, pdfFilePath);

    return res.status(200).json({
      status: "Success",
      message: "Cartazes criados com sucesso!",
      download: `${req.protocol}://${req.get("host")}/pdfs/${pdfFileName}`
    });
  } catch (e) {
    console.error(`Erro ao gerar cartaz ${template.id}:`, e);

    return res.status(500).json({
      status: "Error",
      message: "Não foi possível gerar os cartazes. Tente novamente."
    });
  }
};
