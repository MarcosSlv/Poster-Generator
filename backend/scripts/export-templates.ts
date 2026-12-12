// Grava a lista pública de modelos (a mesma de GET /api/posters/templates) no front,
// para a aba de cada modelo abrir na hora, sem esperar o servidor.
//
//   yarn templates:export   gera front-end/src/generated/templates.json
//   yarn templates:check    falha se o arquivo estiver desatualizado
//
// Rode o export sempre que criar ou mudar um modelo em src/templates/.
import fs from "fs";
import path from "path";

import { listTemplates } from "../src/templates";
import { toPublicTemplate } from "../src/templates/types";

const outputPath = path.resolve(__dirname, "../../front-end/src/generated/templates.json");
const content = `${JSON.stringify(listTemplates().map(toPublicTemplate), null, 2)}\n`;

if (process.argv.includes("--check")) {
  const current = fs.existsSync(outputPath) ? fs.readFileSync(outputPath, "utf8").replace(/\r\n/g, "\n") : "";

  if (current !== content) {
    console.error("front-end/src/generated/templates.json está desatualizado. Rode: yarn templates:export");
    process.exit(1);
  }

  console.log("Modelos do front em dia.");
} else {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, content);
  console.log(`Modelos gravados em ${path.relative(process.cwd(), outputPath)}.`);
}
