import { Request, Response } from "express";
import { generatePosterService } from "../services/GeneratePostersService";
import { sendPdf } from "../utils/sendPdf";
import { posterContent, comboPosterContent } from "../types/posterContent";
import { REQUIRED_FIELDS, validateSheet } from "../services/sheetValidation";

type PosterKind = {
  tamanho: string;
  requiredFields: string[];
  label: string;
};

const POSTER_KINDS: Record<"big" | "small" | "combo", PosterKind> = {
  big: { tamanho: "cartaz-grande", requiredFields: REQUIRED_FIELDS.default, label: "grande" },
  small: { tamanho: "cartaz-pequeno", requiredFields: REQUIRED_FIELDS.default, label: "pequeno" },
  combo: { tamanho: "cartaz-combo", requiredFields: REQUIRED_FIELDS.combo, label: "combo" }
};

const createPosterHandler = ({ tamanho, requiredFields, label }: PosterKind) =>
  async (req: Request, res: Response) => {
    try {
      const sheet: posterContent[] | comboPosterContent[] = req.body.sheet;

      const validation = validateSheet(sheet, requiredFields);

      if (!validation.ok) {
        return res.status(400).json({
          status: "Fail",
          message: validation.message
        });
      }

      const pdf = await generatePosterService(sheet, tamanho);

      return sendPdf(res, pdf);
    } catch (e) {
      console.error(`Erro ao gerar cartaz ${label}:`, e);

      return res.status(500).json({
        status: "Error",
        message: "Não foi possível gerar os cartazes. Tente novamente."
      });
    }
  };

export const generateBigPoster = createPosterHandler(POSTER_KINDS.big);
export const generateSmallPoster = createPosterHandler(POSTER_KINDS.small);
export const generateComboPoster = createPosterHandler(POSTER_KINDS.combo);
