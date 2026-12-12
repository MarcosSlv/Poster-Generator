import express, { NextFunction, Request, Response } from "express";
import { router } from "./routes/index";

import cors from "cors";
import rateLimit from "express-rate-limit";

const normalizeOrigin = (origin: string) => origin.trim().toLowerCase().replace(/\/+$/, "");

const allowedOrigins = (process.env.CORS_ORIGIN ?? "").split(",").map(normalizeOrigin).filter(Boolean);

// Uma entrada pode ter "*" no lugar de parte do endereço, para os previews da Vercel,
// cujo endereço muda a cada deploy: "https://poster-generator-*-meu-time.vercel.app".
// O "*" casa só letras, números e hífen: não atravessa "." nem "/", então não
// libera outro domínio.
const originMatcher = (allowed: string) => {
  if (!allowed.includes("*")) {
    return (origin: string) => origin === allowed;
  }

  const pattern = allowed
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join("[a-z0-9-]+");
  const regex = new RegExp(`^${pattern}$`);

  return (origin: string) => regex.test(origin);
};

const originMatchers = allowedOrigins.map(originMatcher);

if (allowedOrigins.length === 0) {
  console.warn("CORS_ORIGIN não configurado: todas as origens serão aceitas.");
}

class CorsError extends Error {
  constructor(origin: string) {
    super(`Origem não permitida pelo CORS: ${origin}`);
    this.name = "CorsError";
  }
}

const app = express();

app.set("trust proxy", 1);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.length === 0) {
      return callback(null, true);
    }

    if (originMatchers.some((matches) => matches(normalizeOrigin(origin)))) {
      return callback(null, true);
    }

    return callback(new CorsError(origin));
  },
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: false,
  maxAge: 86400,
}));

app.use(express.json({ limit: "1mb" }));

app.use("/api/assistant", rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    status: "Fail",
    message: "Muitos pedidos ao assistente em pouco tempo. Aguarde um instante e tente novamente."
  }
}));

app.use("/api", rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    status: "Fail",
    message: "Muitas requisições em pouco tempo. Aguarde um instante e tente novamente."
  }
}), router);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof CorsError) {
    return res.status(403).json({
      status: "Fail",
      message: "Origem não autorizada."
    });
  }

  const bodyErrorType = (err as Error & { type?: string }).type;

  if (bodyErrorType === "entity.parse.failed") {
    return res.status(400).json({
      status: "Fail",
      message: "Corpo da requisição inválido."
    });
  }

  if (bodyErrorType === "entity.too.large") {
    return res.status(413).json({
      status: "Fail",
      message: "Os dados enviados passaram do tamanho permitido. Envie em partes."
    });
  }

  console.error("Erro não tratado:", err);

  return res.status(500).json({
    status: "Error",
    message: "Não foi possível processar a requisição."
  });
});

// A Vercel detecta o Express e carrega este arquivo com import(): de um módulo
// CommonJS, o export padrão é o próprio module.exports, que precisa ser o app.
export = app;
