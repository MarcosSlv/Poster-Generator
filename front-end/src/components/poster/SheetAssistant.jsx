import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

import { assistantService } from "../../services/assistantService";
import { getRequestErrorMessage } from "../../services/requestError";
import useTemplates from "../../hooks/useTemplates";
import useSessionState, { SESSION_PREFIX, clearSession } from "../../hooks/useSessionState";

import Button from "../ui/Button";
import ErrorText from "../ui/ErrorText";
import Spinner from "../ui/Spinner";
import AssistantBlock from "./assistant/AssistantBlock";
import { blockFor } from "./assistant/blockFields";
import { posterCount } from "./sheetPreviewText";

const FALLBACK_ERROR = "Não foi possível formatar a lista. Tente novamente.";
const NOT_DEPLOYED_ERROR = "O assistente ainda não existe no servidor que este site está usando.";

const SELECT_CLASS = "w-full rounded-lg border border-field bg-input px-4 py-2 text-foreground outline-none transition hover:border-foreground focus:border-ring focus:ring-1 focus:ring-ring";

const DEFAULT_PLACEHOLDER = "COXINHA DA ASA AURORA PREMIUM APIMENTADA 800G R$ 13,99\nCUPIM BOVINO POR KG R$ 34,99\nPÃO DE FORMA GUARANY TRAD. 450G 2 R$ 5,00";

const BUILT_IN_MODES = [
  { value: "auto", label: "Automático (padrão e 10zão)", hint: "O assistente identifica sozinho o que é promoção normal e o que é 10zão." },
  { value: "promocional", label: "Padrão", hint: "Todas as ofertas viram cartaz padrão." },
  { value: "combo", label: "10zão", hint: "Todas as ofertas viram cartaz 10zão." }
];

// Exemplo de entrada a partir das linhas de exemplo do modelo: produto e preços.
const templatePlaceholder = (template) =>
  (template.example ?? [])
    .map((row) => [
      row.produto,
      ...template.fields.filter((field) => field.type === "price" && row[field.name]).map((field) => `R$ ${row[field.name]}`)
    ].join(" "))
    .join("\n");

// Texto, modelo e resultado ficam na sessão: recarregar não perde a formatação (que é paga).
const ASSISTANT_KEY = `${SESSION_PREFIX}assistente:`;
const BLOCK_KEY = `${ASSISTANT_KEY}bloco:`;

const sharedDefaults = (template) =>
  Object.fromEntries((template?.fields ?? [])
    .filter((field) => field.shared)
    .map((field) => [field.name, field.default ?? ""]));

function SheetAssistant() {
  const [texto, setTexto] = useSessionState(`${ASSISTANT_KEY}texto`, "");
  const [resultado, setResultado] = useSessionState(`${ASSISTANT_KEY}resultado`, null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [modelo, setModelo] = useSessionState(`${ASSISTANT_KEY}modelo`, "auto");
  // Chamada e rodapé de cada modelo: trocar de modelo não apaga os do outro,
  // e os blocos já formatados continuam com os seus.
  const [fixosPorModelo, setFixosPorModelo] = useSessionState(`${ASSISTANT_KEY}fixos`, {});
  // Cada formatação nova recomeça os blocos (tabelas e PDFs da rodada anterior).
  const [rodada, setRodada] = useSessionState(`${ASSISTANT_KEY}rodada`, 0);
  const [modeloDoResultado, setModeloDoResultado] = useSessionState(`${ASSISTANT_KEY}modeloDoResultado`, null);
  // Blocos com edições ou cartazes criados: formatar de novo pede confirmação.
  const [blocosComTrabalho, setBlocosComTrabalho] = useState({});
  const [confirmando, setConfirmando] = useState(false);
  const formatButtonRef = useRef(null);
  const keepButtonRef = useRef(null);
  // Depois de abrir ou fechar a confirmação, o foco vai para o botão que a substitui.
  const confirmTouched = useRef(false);

  useEffect(() => {
    if (!confirmTouched.current) {
      return;
    }

    (confirmando ? keepButtonRef : formatButtonRef).current?.focus();
  }, [confirmando]);

  const { templates, error: templatesError, retry: retryTemplates } = useTemplates();
  const assistantTemplates = templates.filter((template) => template.assistant);
  const template = assistantTemplates.find((item) => item.id === modelo);
  const sharedFields = template ? template.fields.filter((field) => field.shared) : [];
  const builtInMode = BUILT_IN_MODES.find((mode) => mode.value === modelo);

  const fixosDe = (id) => fixosPorModelo[id] ?? sharedDefaults(assistantTemplates.find((item) => item.id === id));
  const fixos = fixosDe(modelo);

  const setFixo = (name, value) => {
    setFixosPorModelo((current) => ({ ...current, [modelo]: { ...fixos, [name]: value } }));
  };

  const blocos = resultado?.blocos ?? [];
  const avisos = resultado?.avisos ?? [];
  const temTrabalho = Object.values(blocosComTrabalho).some(Boolean);

  const reportWork = (tipo, hasWork) => {
    setBlocosComTrabalho((current) => (current[tipo] === hasWork ? current : { ...current, [tipo]: hasWork }));
  };

  // Trocar o modelo só vale para a próxima formatação: os blocos abaixo continuam.
  const handleModeloChange = (event) => {
    setModelo(event.target.value);
    setError("");
  };

  // Os blocos anteriores só saem quando a formatação nova chega: se ela falhar, continuam.
  const format = async () => {
    setConfirmando(false);
    setError("");
    setIsLoading(true);

    try {
      const response = await assistantService.formatSheet(texto, modelo, template ? fixos : undefined);

      if (response.status === "Success") {
        setBlocosComTrabalho({});
        // As edições guardadas eram dos blocos antigos.
        clearSession(BLOCK_KEY);
        setResultado(response);
        setModeloDoResultado(modelo);
        setRodada((current) => current + 1);
      } else {
        setError(response.message || FALLBACK_ERROR);
      }
    } catch (requestError) {
      console.error("Erro ao formatar a lista:", requestError);

      setError(requestError?.response?.status === 404
        ? NOT_DEPLOYED_ERROR
        : getRequestErrorMessage(requestError, FALLBACK_ERROR));
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormat = (event) => {
    event.preventDefault();

    if (temTrabalho) {
      confirmTouched.current = true;
      setConfirmando(true);
      return;
    }

    format();
  };

  const cancelReplace = () => {
    setConfirmando(false);
  };

  const nomeDoModelo = (id) => BUILT_IN_MODES.find((mode) => mode.value === id)?.label
    ?? assistantTemplates.find((item) => item.id === id)?.label ?? id;

  return (
    <div className="text-card-foreground">
      <form onSubmit={handleFormat}>
        <label htmlFor="modelo" className="mb-2 block text-center">
          Modelo do cartaz
        </label>

        <select id="modelo" value={modelo} onChange={handleModeloChange} className={`${SELECT_CLASS} mb-4`}>
          {BUILT_IN_MODES.map((mode) => <option key={mode.value} value={mode.value}>{mode.label}</option>)}
          {assistantTemplates.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>

        {resultado && modeloDoResultado !== modelo && (
          <p role="status" className="-mt-2 mb-4 text-center text-sm text-muted-foreground">
            Vale para a próxima formatação. Os blocos abaixo continuam em {nomeDoModelo(modeloDoResultado)}.
          </p>
        )}

        {templatesError && (
          <p role="status" className="-mt-2 mb-4 text-center text-sm text-muted-foreground">
            Modelos personalizados indisponíveis no momento.{" "}
            <button
              type="button"
              onClick={retryTemplates}
              className="font-semibold underline transition hover:text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Tentar de novo
            </button>
          </p>
        )}

        {sharedFields.length > 0 && (
          <div className="mb-4">
            {/* Rótulo e campo em linhas da grade: os campos ficam lado a lado na mesma altura. */}
            <div className="grid grid-cols-2 gap-x-3">
              {sharedFields.map((field) => (
                <div key={field.name} className="row-span-2 grid min-w-0 grid-rows-subgrid [&>label]:self-end">
                  <label htmlFor={`fixo-${field.name}`} className="mb-1 block text-center text-sm">
                    {field.label}
                  </label>
                  <input
                    id={`fixo-${field.name}`}
                    type="text"
                    value={fixos[field.name] ?? ""}
                    placeholder={field.placeholder}
                    aria-describedby="fixos-nota"
                    onChange={(event) => setFixo(field.name, event.target.value)}
                    className="w-full rounded-lg border border-field bg-input px-3 py-2 text-center text-base text-foreground sm:text-sm outline-none transition placeholder:text-muted-foreground hover:border-foreground focus:border-ring focus:ring-1 focus:ring-ring"
                  />
                </div>
              ))}
            </div>
            <p id="fixos-nota" className="mt-1 text-center text-xs text-muted-foreground">
              Valem para todos os cartazes da lista.
            </p>
          </div>
        )}

        <label htmlFor="ofertas" className="mb-2 block text-center">
          Cole a lista de ofertas, uma por linha
        </label>

        <textarea
          id="ofertas"
          rows={8}
          value={texto}
          onChange={(event) => setTexto(event.target.value)}
          placeholder={template ? templatePlaceholder(template) : DEFAULT_PLACEHOLDER}
          className="w-full resize-y rounded-lg border border-field bg-input px-4 py-3 font-mono text-base text-foreground sm:text-sm outline-none transition placeholder:text-muted-foreground hover:border-foreground focus:border-ring focus:ring-1 focus:ring-ring"
        />

        <p className="mt-2 text-center text-sm text-muted-foreground">
          {template ? template.description : builtInMode?.hint}
        </p>

        <ErrorText alert className="mb-2 mt-2">{error}</ErrorText>

        {confirmando ? (
          <div role="group" aria-labelledby="substituir-titulo" className="mt-4 rounded-lg border border-warning p-3 text-center">
            <p id="substituir-titulo" className="text-sm font-semibold text-warning">
              Formatar de novo substitui os blocos abaixo, com as edições e os cartazes já criados.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Button type="button" text="Substituir os blocos" onClick={format} />
              <Button ref={keepButtonRef} variant="secondary" text="Manter os blocos" onClick={cancelReplace} />
            </div>
          </div>
        ) : (
          <div className="mt-4 flex justify-center">
            {isLoading ? (
              <Button disabled text={<Spinner label="Formatando a lista" className="mx-8" />} />
            ) : (
              <Button ref={formatButtonRef} type="submit" text="Formatar" disabled={texto.trim() === ""} />
            )}
          </div>
        )}
      </form>

      {resultado && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="mt-6 space-y-6"
        >
          {avisos.length > 0 && (
            <ul className="space-y-1 rounded-lg border border-border bg-muted p-3 text-sm text-warning">
              {avisos.map((aviso, index) => (
                <li key={`${index}-${aviso}`}>{aviso}</li>
              ))}
            </ul>
          )}

          {blocos.length === 0 && avisos.length === 0 && (
            <p className="text-center text-sm text-muted-foreground">
              Nenhuma oferta foi identificada no texto enviado.
            </p>
          )}

          <p role="status" className="sr-only">
            {blocos.map(({ tipo, linhas }) => `${blockFor(tipo, templates)?.titulo ?? tipo}: ${posterCount(linhas.length)}`).join(", ")}
          </p>

          {blocos.map(({ tipo, linhas }) => {
            const block = blockFor(tipo, templates);

            return block
              ? <AssistantBlock key={`${rodada}-${tipo}`} storageKey={`${BLOCK_KEY}${rodada}-${tipo}`} block={block} linhas={linhas} fixos={fixosDe(tipo)} onWorkChange={(hasWork) => reportWork(tipo, hasWork)} />
              : null;
          })}
        </motion.div>
      )}
    </div>
  );
}

export default SheetAssistant;
