// Entrada do backend como função serverless da Vercel: o mesmo app Express de
// src/server.ts, sem app.listen. O vercel.json manda todas as rotas para cá.
// A declaração do fontkit fica em src/types; compilando só esta entrada, ela vem por aqui.
/// <reference path="../src/types/fontkit.d.ts" />
import { app } from "../src/app";

export default app;
