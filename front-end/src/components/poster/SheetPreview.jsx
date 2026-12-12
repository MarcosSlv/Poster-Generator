import PropTypes from "prop-types";
import { MdErrorOutline, MdWarningAmber } from "react-icons/md";

import { posterCount } from "./sheetPreviewText";

// Sem a tabela das linhas, os quadros listam mais casos antes do "e mais N".
const LIST_LIMIT = 10;

// Depois de "Medida:", a mensagem continua em minúscula: "Medida: use UN ou KG".
const continued = (text) => text.charAt(0).toLowerCase() + text.slice(1);

const lineCount = (count) => (count === 1 ? "1 linha com problema fica" : `${count} linhas com problema ficam`);

// Resumo da planilha lida, antes de gerar: quantos cartazes saem, as linhas com
// problema (ficam de fora) e os preços a conferir. As linhas em si não são listadas.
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
