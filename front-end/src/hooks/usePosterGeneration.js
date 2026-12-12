import { useCallback, useEffect, useRef, useState } from "react";

import { getRequestErrorMessage } from "../services/requestError";

const FALLBACK_ERROR = "Erro ao criar cartaz. Por favor, tente novamente.";
const SUCCESS_MESSAGE = "Cartazes criados com sucesso!";

// Cria os cartazes e guarda o PDF devolvido pelo servidor num endereço local
// (blob:), usado pela prévia e pelo botão Baixar. O endereço é liberado ao
// criar de novo, ao limpar o resultado e ao sair da tela.
const usePosterGeneration = () => {
  const [downloadUrl, setDownloadUrl] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmiting, setIsSubmiting] = useState(false);
  const urlRef = useRef("");

  const releaseUrl = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = "";
    }
  }, []);

  useEffect(() => releaseUrl, [releaseUrl]);

  const clearResult = useCallback(() => {
    releaseUrl();
    setDownloadUrl("");
    setSuccessMessage("");
    setSubmitError("");
  }, [releaseUrl]);

  // describeError (opcional) ajusta a mensagem de erro do servidor antes de mostrar,
  // ex.: trocar "cartaz 3" pela linha da planilha.
  const generate = useCallback(async (request, describeError = (message) => message) => {
    clearResult();
    setIsSubmiting(true);

    try {
      const pdf = await request();

      if (!(pdf instanceof Blob) || pdf.size === 0) {
        throw new Error("Resposta sem PDF");
      }

      urlRef.current = URL.createObjectURL(pdf.type === "application/pdf" ? pdf : new Blob([pdf], { type: "application/pdf" }));
      setDownloadUrl(urlRef.current);
      setSuccessMessage(SUCCESS_MESSAGE);
    } catch (error) {
      console.error("Erro ao criar cartaz:", error);
      setSubmitError(describeError(getRequestErrorMessage(error, FALLBACK_ERROR)));
    } finally {
      setIsSubmiting(false);
    }
  }, [clearResult]);

  return { downloadUrl, successMessage, submitError, isSubmiting, generate, clearResult };
};

export default usePosterGeneration;
