import PropTypes from "prop-types";
import { MdErrorOutline, MdWarningAmber } from "react-icons/md";

import { posterCount } from "./sheetPreviewText";

const LIST_LIMIT = 5;

// Depois de "Medida:", a mensagem continua em minúscula: "Medida: use UN ou KG".
const continued = (text) => text.charAt(0).toLowerCase() + text.slice(1);

const lineCount = (count) => (count === 1 ? "1 linha com problema fica" : `${count} linhas com problema ficam`);

// Linhas lidas da planilha, mostradas antes de gerar: o que vai ser impresso.
// As linhas com problema aparecem marcadas e ficam de fora; as válidas viram cartaz.
function SheetPreview({ lines, columns, loading = false }) {
  const labelFor = (field) => columns.find((column) => column.key === field)?.label ?? field;

  const validCount = lines.filter((line) => line.valid).length;
  const invalidLines = lines.filter((line) => !line.valid);
  const warnings = lines.flatMap((line) =>
    Object.entries(line.warnings).map(([field, suggestion]) => ({ line, field, suggestion })));

  let status = "";

  if (loading) {
    status = "Lendo a planilha…";
  } else if (validCount > 0 && invalidLines.length > 0) {
    // O quadro abaixo diz quantas linhas ficam de fora; aqui, só o que vai sair.
    status = `${posterCount(validCount)} ${validCount === 1 ? "pronto" : "prontos"}`;
  } else if (validCount > 0) {
    status = `${posterCount(validCount)} na planilha`;
  }

  if (loading || lines.length === 0) {
    return (
      <div className="mt-4">
        <p role="status" className="text-center text-sm font-semibold text-card-foreground">{status}</p>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-2">
      <p role="status" className="text-center text-sm font-semibold text-card-foreground">{status}</p>

      {invalidLines.length > 0 && (
        <div className="rounded-lg border border-error px-3 py-2 text-sm">
          <p className="flex items-start gap-1 font-semibold text-error">
            <MdErrorOutline aria-hidden="true" className="mt-0.5 shrink-0 text-base" />
            <span>{lineCount(invalidLines.length)} de fora:</span>
          </p>
          <ul className="mt-1 space-y-0.5 text-card-foreground">
            {invalidLines.slice(0, LIST_LIMIT).map((line) => (
              <li key={line.line}>
                <span className="font-semibold">Linha {line.line}</span>
                {" · "}
                {Object.entries(line.problems).map(([field, problem]) => `${labelFor(field)}: ${continued(problem)}`).join("; ")}
              </li>
            ))}
            {invalidLines.length > LIST_LIMIT && <li>e mais {invalidLines.length - LIST_LIMIT}.</li>}
          </ul>
          <p className="mt-1 text-muted-foreground">
            {invalidLines.length === 1 ? "Para incluí-la" : "Para incluí-las"}, corrija na planilha e escolha o arquivo de novo.
          </p>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="rounded-lg border border-warning px-3 py-2 text-sm">
          <p className="flex items-start gap-1 font-semibold text-warning">
            <MdWarningAmber aria-hidden="true" className="mt-0.5 shrink-0 text-base" />
            <span>{warnings.length === 1 ? "Confira 1 preço sem vírgula:" : `Confira ${warnings.length} preços sem vírgula:`}</span>
          </p>
          <ul className="mt-1 space-y-0.5 tabular-nums text-card-foreground">
            {warnings.slice(0, LIST_LIMIT).map(({ line, field, suggestion }) => (
              <li key={`${line.line}-${field}`}>
                <span className="font-semibold">Linha {line.line}</span>: sai <span className="whitespace-nowrap">R$ {line.values[field]}</span>. Era <span className="whitespace-nowrap">R$ {suggestion}</span>?
              </li>
            ))}
            {warnings.length > LIST_LIMIT && <li>e mais {warnings.length - LIST_LIMIT}.</li>}
          </ul>
          <p className="mt-1 text-muted-foreground">Se estiver errado, corrija na planilha e escolha o arquivo de novo.</p>
        </div>
      )}

      <div className="max-h-64 overflow-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Linhas lidas da planilha</caption>
          <thead className="sticky top-0 bg-card text-muted-foreground">
            <tr>
              <th scope="col" className="whitespace-nowrap border-b border-border px-3 py-2 text-right font-semibold">Linha</th>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`whitespace-nowrap border-b border-border px-3 py-2 font-semibold ${column.numeric ? "text-right" : ""}`}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.line} className="border-b border-border last:border-0">
                <th
                  scope="row"
                  className={`whitespace-nowrap px-3 py-2 text-right align-top font-normal tabular-nums ${line.valid ? "text-muted-foreground" : "font-semibold text-error"}`}
                >
                  {!line.valid && <MdErrorOutline aria-hidden="true" className="mr-1 inline align-[-2px]" />}
                  {line.line}
                  {!line.valid && <span className="sr-only">, fica de fora</span>}
                </th>
                {columns.map((column, columnIndex) => {
                  const problem = line.problems[column.key];
                  const suggestion = line.warnings[column.key];
                  const value = String(line.values[column.key] ?? "");
                  let tone = "";

                  if (problem) {
                    tone = "font-semibold text-error";
                  } else if (suggestion) {
                    tone = "font-semibold text-warning";
                  }

                  return (
                    <td
                      key={column.key}
                      // Só a primeira coluna (o produto) quebra linha; preço e medida ficam inteiros.
                      className={`px-3 py-2 align-top ${columnIndex === 0 ? "break-words" : "whitespace-nowrap"} ${column.numeric ? "text-right tabular-nums" : ""} ${tone}`}
                    >
                      {problem && <MdErrorOutline aria-hidden="true" className="mr-1 inline align-[-2px]" />}
                      {!problem && suggestion && <MdWarningAmber aria-hidden="true" className="mr-1 inline align-[-2px]" />}
                      {value || "—"}
                      {problem && <span className="sr-only"> ({problem})</span>}
                      {!problem && suggestion && <span className="sr-only"> (confira: era {suggestion}?)</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

SheetPreview.propTypes = {
  lines: PropTypes.arrayOf(PropTypes.shape({
    line: PropTypes.number.isRequired,
    values: PropTypes.object.isRequired,
    problems: PropTypes.objectOf(PropTypes.string).isRequired,
    warnings: PropTypes.objectOf(PropTypes.string).isRequired,
    valid: PropTypes.bool.isRequired
  })).isRequired,
  columns: PropTypes.arrayOf(PropTypes.shape({
    key: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    numeric: PropTypes.bool
  })).isRequired,
  loading: PropTypes.bool
};

export default SheetPreview;
