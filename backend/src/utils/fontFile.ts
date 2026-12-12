import fs from "fs";
import path from "path";

// A fonte Urbane fica só no servidor (a licença não permite servi-la pelo site);
// cada PDF leva apenas as letras usadas. Aqui o arquivo é lido uma vez e reaproveitado
// pelo desenho (pdfmake) e pela medida do texto (fontkit).
const FONT_FILE = "Urbane-Bold.ttf";

// Rodando de dist/ (build) ou de src/ (dev), a fonte fica em ../utils/fonts.
// Na Vercel, o nome escrito por extenso no primeiro caminho deixa o rastreamento
// de arquivos incluir a fonte na função; os outros são a partir da raiz do backend.
const CANDIDATES = [
  path.join(__dirname, "fonts", "Urbane-Bold.ttf"),
  path.join(process.cwd(), "src", "utils", "fonts", FONT_FILE),
  path.join(process.cwd(), "dist", "utils", "fonts", FONT_FILE)
];

const fontPath = CANDIDATES.find((candidate) => fs.existsSync(candidate));

if (!fontPath) {
  throw new Error(`Fonte ${FONT_FILE} não encontrada. Procurada em: ${CANDIDATES.join(", ")}`);
}

export const URBANE_FONT_NAME = FONT_FILE;
export const urbaneFontBuffer: Buffer = fs.readFileSync(fontPath);
