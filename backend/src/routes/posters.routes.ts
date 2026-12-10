import { Router } from "express";
import { generateBigPoster, generateSmallPoster, generateComboPoster } from "../controllers/PostersController";
import { generateCustomPoster, listPosterTemplates } from "../controllers/TemplatesController";

const postersRouter = Router();

postersRouter.post("/big", generateBigPoster);
postersRouter.post("/small", generateSmallPoster);
postersRouter.post("/combo", generateComboPoster);

postersRouter.get("/templates", listPosterTemplates);
postersRouter.post("/custom/:id", generateCustomPoster);

export default postersRouter;
