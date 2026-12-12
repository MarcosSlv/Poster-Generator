import { useCallback, useEffect, useState } from "react";

import { templateService } from "../services/templateService";
import { getRequestErrorMessage } from "../services/requestError";

const LOAD_ERROR = "Não foi possível carregar os modelos de cartaz.";

// A lista de modelos muda só com um deploy novo: busca uma vez e guarda.
let cached = null;
let pending = null;
// Telas que usam a lista: quando uma nova tentativa dá certo, todas recebem os modelos.
const listeners = new Set();

const loadTemplates = () => {
  if (!pending) {
    pending = templateService.list()
      .then((data) => {
        if (data.status !== "Success" || !Array.isArray(data.templates)) {
          throw new Error(data.message || LOAD_ERROR);
        }

        cached = data.templates;
        listeners.forEach((listener) => listener(cached));
        return cached;
      })
      .catch((error) => {
        pending = null;
        throw error;
      });
  }

  return pending;
};

const useTemplates = () => {
  const [templates, setTemplates] = useState(cached ?? []);
  const [loading, setLoading] = useState(cached === null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const listener = (list) => {
      setTemplates(list);
      setLoading(false);
      setError("");
    };

    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);

  useEffect(() => {
    if (cached) {
      return;
    }

    let active = true;

    setLoading(true);
    setError("");

    loadTemplates()
      .then((list) => {
        if (active) {
          setTemplates(list);
          setLoading(false);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError?.response?.status === 404
            ? "Os modelos personalizados ainda não existem no servidor que este site está usando."
            : getRequestErrorMessage(requestError, LOAD_ERROR));
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  return { templates, loading, error, retry };
};

export default useTemplates;
