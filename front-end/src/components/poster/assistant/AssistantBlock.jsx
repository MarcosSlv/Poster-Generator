import { useEffect, useId, useRef, useState } from "react";
import PropTypes from "prop-types";
import { MdCheck, MdClose, MdContentCopy, MdDeleteOutline, MdDownload, MdEdit, MdExpandLess, MdWarningAmber } from "react-icons/md";

import usePosterGeneration from "../../../hooks/usePosterGeneration";
import { rowsToTsv } from "../../../services/sheetParser";
import { downloadSheet } from "../../../services/sheetWriter";

import Button from "../../ui/Button";
import ErrorText from "../../ui/ErrorText";
import LockedFields from "../../ui/LockedFields";
import PriceHint from "../../ui/PriceHint";
import SwitchPosterSize from "../../ui/SwitchPosterSize";
import DownloadResult from "../DownloadResult";
import SubmitPosterButton from "../SubmitPosterButton";
import { posterCount, sheetSubmitLabel } from "../sheetPreviewText";
import { MEASURES } from "../template/templateFields";
import { prepareRow, rowProblems } from "./blockFields";

const COPY_FEEDBACK_MS = 2000;

const CONTROL_CLASS = "w-full rounded-md border bg-input px-2 py-1.5 text-base text-foreground sm:text-sm outline-none transition hover:border-foreground focus:border-ring focus:ring-1 focus:ring-ring";

const SECONDARY_ACTION_CLASS = "flex items-center rounded-lg border border-border px-3 py-1 text-sm font-semibold transition hover:bg-accent hover:text-accent-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

const INPUT_MODE = { price: "decimal", quantity: "numeric" };

const plural = (count, one, many) => (count === 1 ? one : many);

// Uma célula editável: rótulo, controle e o problema do campo, ligados para leitores de tela.
function Cell({ id, field, line, value, problem, onChange, hideLabel = false }) {
  const problemId = `${id}-problema`;
  const hintId = `${id}-dica`;
  const isPrice = field.type === "price";
  const borderClass = problem ? "border-error" : "border-field";
  const shared = {
    id,
    value,
    "aria-invalid": problem ? true : undefined,
    "aria-describedby": problem ? problemId : (isPrice ? hintId : undefined),
    onChange: (event) => onChange(event.target.value)
  };

  // Valor calculado (preço de cada do 10zão): só leitura, com a conta ao lado.
  if (field.type === "computed") {
    return (
      <div className="min-w-0">
        <label htmlFor={id} className="mb-0.5 block text-xs text-muted-foreground">
          {field.label}
          <span className="sr-only">, linha {line}</span>
        </label>
        <output id={id} className="block w-full rounded-md border border-dashed border-border px-2 py-1.5 text-sm tabular-nums">
          {value ? <span className="whitespace-nowrap">R$ {value}</span> : <span className="text-muted-foreground">—</span>}
        </output>
      </div>
    );
  }

  return (
    <div className="min-w-0">
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-0.5 block text-xs text-muted-foreground"}>
        {field.label}
        <span className="sr-only">, linha {line}</span>
      </label>

      {field.type === "measure" ? (
        <select {...shared} className={`${CONTROL_CLASS} ${borderClass}`}>
          {!MEASURES.includes(value) && <option value={value}>{value || "—"}</option>}
          {MEASURES.map((measure) => <option key={measure} value={measure}>{measure}</option>)}
        </select>
      ) : (
        <input
          {...shared}
          type="text"
          inputMode={INPUT_MODE[field.type]}
          autoComplete="off"
          className={`${CONTROL_CLASS} ${borderClass} ${field.type === "price" || field.type === "quantity" ? "tabular-nums" : ""}`}
        />
      )}

      {problem && <p id={problemId} className="mt-0.5 text-xs font-semibold text-error">{problem}</p>}
      {isPrice && !problem && <PriceHint id={hintId} value={value} onUseSuggestion={onChange} className="mt-0.5" />}
    </div>
  );
}

Cell.propTypes = {
  id: PropTypes.string.isRequired,
  field: PropTypes.shape({ label: PropTypes.string.isRequired, type: PropTypes.string.isRequired }).isRequired,
  line: PropTypes.number.isRequired,
  value: PropTypes.string.isRequired,
  problem: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  hideLabel: PropTypes.bool
};

const initialRows = (fields, linhas) =>
  linhas.map((linha, index) => {
    const row = { ...linha, _key: index };

    fields.forEach((field) => {
      const value = String(linha[field.name] ?? "");
      row[field.name] = field.type === "measure" ? value.trim().toUpperCase() : value;
    });

    return row;
  });

// Um bloco do resultado do assistente: o resumo das linhas de um modelo e a
// criação dos cartazes direto daqui. A lista editável fica recolhida em "Revisar"
// (aberta de início só quando alguma linha precisa de correção).
function AssistantBlock({ block, linhas, fixos = {}, onWorkChange, onClose }) {
  const uid = useId();
  const [rows, setRows] = useState(() => initialRows(block.fields, linhas));
  const [size, setSize] = useState("cartaz-grande");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const [edited, setEdited] = useState(false);
  const [confirmingClose, setConfirmingClose] = useState(false);
  const closeButtonRef = useRef(null);
  const keepButtonRef = useRef(null);
  const copyTimer = useRef(null);
  const { downloadUrl, successMessage, submitError, isSubmiting, generate, clearResult } = usePosterGeneration();

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  // Avisa a tela do assistente quando há trabalho a perder (edições ou cartazes criados).
  // O callback fica numa ref: só a mudança de hasWork avisa, não cada render do pai.
  const hasWork = edited || Boolean(downloadUrl);
  const onWorkChangeRef = useRef(onWorkChange);

  useEffect(() => {
    onWorkChangeRef.current = onWorkChange;
  });

  useEffect(() => {
    onWorkChangeRef.current?.(hasWork);
  }, [hasWork]);

  // Chamada e rodapé valem para o lote e vêm dos campos acima da lista, como estão agora.
  const sharedFields = block.sharedFields ?? [];
  const sharedValues = Object.fromEntries(sharedFields.map((field) => [field.name, String(fixos[field.name] ?? "").trim()]));
  const sharedKey = JSON.stringify(sharedValues);

  // Mudou a chamada ou o rodapé depois de criar: o PDF já não vale.
  useEffect(() => {
    clearResult();
  }, [sharedKey, clearResult]);

  const [mainField, ...otherFields] = block.fields;
  const problems = rows.map((row) => rowProblems(block.fields, row));
  const problemCount = problems.reduce((total, rowProblem) => total + Object.keys(rowProblem).length, 0);
  const [reviewOpen, setReviewOpen] = useState(problemCount > 0);

  // Linhas para a API e para a planilha, sem a chave interna da lista.
  const preparedRows = () => rows.map((row) => {
    const prepared = { ...prepareRow(block.fields, row), ...sharedValues };
    delete prepared._key;
    return prepared;
  });

  const updateCell = (key, name, value) => {
    setRows((current) => current.map((row) => (row._key === key ? { ...row, [name]: value } : row)));
    setEdited(true);
  };

  const removeRow = (key) => {
    setRows((current) => current.filter((row) => row._key !== key));
    setEdited(true);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (problemCount > 0 || rows.length === 0) {
      return;
    }

    generate(() => block.generate(preparedRows(), size));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rowsToTsv(preparedRows(), block.layout.columns));

      setCopyError("");
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), COPY_FEEDBACK_MS);
    } catch {
      setCopyError("Não foi possível copiar automaticamente. Baixe a planilha.");
    }
  };

  // Só pede confirmação quando há edições que ainda não viraram cartazes.
  const askBeforeClosing = confirmingClose && !downloadUrl;

  useEffect(() => {
    if (askBeforeClosing) {
      keepButtonRef.current?.focus();
    }
  }, [askBeforeClosing]);

  const handleClose = () => {
    if (edited && !downloadUrl) {
      setConfirmingClose(true);
      return;
    }

    onClose();
  };

  const keepBlock = () => {
    setConfirmingClose(false);
    closeButtonRef.current?.focus();
  };

  const titleId = `${uid}-titulo`;
  const listId = `${uid}-lista`;
  const cellId = (row, field) => `${uid}-${row._key}-${field.name}`;
  return (
    <section aria-labelledby={titleId} className="rounded-lg border border-border">
      <header className="border-b border-border px-3 py-2">
        <div className="flex items-start justify-between gap-2">
          <h3 id={titleId} className="font-semibold">
            {block.titulo} · {posterCount(rows.length)}
          </h3>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            disabled={isSubmiting}
            aria-label={`Fechar ${block.titulo}`}
            title="Fechar"
            className="-mb-3 -mr-3 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-xl text-muted-foreground transition hover:bg-accent hover:text-accent-foreground focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MdClose aria-hidden="true" />
          </button>
        </div>
        {sharedFields.length > 0 && (
          <p className="mt-0.5 text-sm text-muted-foreground">
            {sharedFields.map((field) => `${field.label}: ${sharedValues[field.name] || "sem texto"}`).join(" · ")}
          </p>
        )}
        {!downloadUrl && (
          <p className="mt-1 flex items-start gap-1 text-sm font-semibold text-warning">
            <MdWarningAmber aria-hidden="true" className="mt-0.5 shrink-0 text-base" />
            Confira antes de imprimir: o assistente pode errar.
          </p>
        )}
      </header>

      {askBeforeClosing && (
        <div role="group" aria-labelledby={`${uid}-fechar`} className="border-b border-border p-3 text-center">
          <p id={`${uid}-fechar`} className="text-sm font-semibold text-warning">
            Fechar descarta as alterações que você fez na lista.
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button text="Fechar mesmo assim" disabled={isSubmiting} onClick={onClose} />
            <Button ref={keepButtonRef} variant="secondary" text="Manter" onClick={keepBlock} />
          </div>
        </div>
      )}

      {downloadUrl ? (
        <div className="px-3 pb-4">
          <DownloadResult
            downloadUrl={downloadUrl}
            message={successMessage}
            onReset={clearResult}
            resetLabel="Voltar"
          />
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <LockedFields locked={isSubmiting}>
            {reviewOpen && (rows.length > 0 ? (
              <ul id={listId} className="divide-y divide-border border-b border-border">
                {rows.map((row, index) => (
                  <li key={row._key} className="space-y-2 px-3 py-3">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <Cell
                          id={cellId(row, mainField)}
                          field={mainField}
                          line={index + 1}
                          value={row[mainField.name]}
                          problem={problems[index][mainField.name]}
                          onChange={(value) => updateCell(row._key, mainField.name, value)}
                          hideLabel
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeRow(row._key)}
                        aria-label={`Remover ${row[mainField.name].trim() || `linha ${index + 1}`}`}
                        title="Remover esta linha"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-xl text-muted-foreground transition hover:bg-accent hover:text-error focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <MdDeleteOutline aria-hidden="true" />
                      </button>
                    </div>

                    <div className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2">
                      {otherFields.map((field) => (
                        <Cell
                          key={field.name}
                          id={cellId(row, field)}
                          field={field}
                          line={index + 1}
                          value={field.compute ? field.compute(row) : row[field.name]}
                          problem={problems[index][field.name]}
                          onChange={(value) => updateCell(row._key, field.name, value)}
                        />
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p id={listId} className="border-b border-border px-3 py-4 text-center text-sm text-muted-foreground">
                Todas as linhas foram removidas. Formate a lista de novo para recomeçar.
              </p>
            ))}

            <div className="px-3 pb-4 pt-1">
              {block.hasSize && <SwitchPosterSize value={size} handleSizeChange={setSize} />}

              <div className={block.hasSize ? "" : "mt-4"}>
                {problemCount > 0 && (
                  <p className="mb-2 text-center text-sm font-semibold text-error">
                    {plural(problemCount, "Corrija o campo marcado", `Corrija os ${problemCount} campos marcados`)} na lista antes de criar.
                  </p>
                )}

                <ErrorText alert className="mb-2">{submitError}</ErrorText>

                <SubmitPosterButton
                  isSubmiting={isSubmiting}
                  disabled={problemCount > 0 || rows.length === 0}
                  label={sheetSubmitLabel(rows)}
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {rows.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => downloadSheet(preparedRows(), block.layout, block.fileName)}
                      aria-label={`Baixar planilha ${block.titulo} com ${posterCount(rows.length)}`}
                      className={SECONDARY_ACTION_CLASS}
                    >
                      <MdDownload aria-hidden="true" className="mr-1 text-lg" />
                      Planilha
                    </button>
                    <button type="button" onClick={handleCopy} className={SECONDARY_ACTION_CLASS}>
                      {copied ? (
                        <>
                          <MdCheck aria-hidden="true" className="mr-1 text-lg text-success" />
                          Copiado!
                        </>
                      ) : (
                        <>
                          <MdContentCopy aria-hidden="true" className="mr-1 text-lg" />
                          Copiar
                        </>
                      )}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setReviewOpen((open) => !open)}
                  aria-expanded={reviewOpen}
                  aria-controls={listId}
                  className={SECONDARY_ACTION_CLASS}
                >
                  {reviewOpen ? (
                    <>
                      <MdExpandLess aria-hidden="true" className="mr-1 text-lg" />
                      Esconder lista
                    </>
                  ) : (
                    <>
                      <MdEdit aria-hidden="true" className="mr-1 text-lg" />
                      Revisar
                    </>
                  )}
                </button>
              </div>
              <ErrorText className="mt-2">{copyError}</ErrorText>
            </div>
          </LockedFields>
        </form>
      )}
    </section>
  );
}

AssistantBlock.propTypes = {
  block: PropTypes.shape({
    titulo: PropTypes.string.isRequired,
    fileName: PropTypes.string.isRequired,
    layout: PropTypes.object.isRequired,
    hasSize: PropTypes.bool,
    fields: PropTypes.arrayOf(PropTypes.object).isRequired,
    sharedFields: PropTypes.arrayOf(PropTypes.object),
    generate: PropTypes.func.isRequired
  }).isRequired,
  linhas: PropTypes.arrayOf(PropTypes.object).isRequired,
  fixos: PropTypes.object,
  onWorkChange: PropTypes.func,
  onClose: PropTypes.func.isRequired
};

export default AssistantBlock;
