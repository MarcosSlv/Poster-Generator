import { useCallback, useEffect, useState } from "react";

import bundledTemplates from "../generated/templates.json";
import { templateService } from "../services/templateService";
import { getRequestErrorMessage } from "../services/requestError";

const LOAD_ERROR = "Não foi possível carregar os modelos de cartaz.";

// A lista vem junto com o site (gerada do backend com `yarn templates:export`):
// as abas dos modelos abrem na hora, sem esperar o servidor. Em segundo plano, a
// lista do servidor é conferida uma vez; se ele tiver novidade, ela substitui a do site.
let cached = bundledTemplates;
let refreshed = false;
let pending = null;
// Telas que usam a lista: quando a do servidor chega, todas recebem.
const listeners = new Set();

const loadTemplates = () => {
  if (!pending) {
    pending = templateService.list()
      .then((data) => {
        if (data.status !== "Success" || !Array.isArray(data.templates)) {
          throw new Error(data.message || LOAD_ERROR);
        }

        cached = data.templates;
        refreshed = true;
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
  const [templates, setTemplates] = useState(cached);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const listener = (list) => {
      setTemplates(list);
      setError("");
    };

    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);

  useEffect(() => {
    if (refreshed) {
      return;
    }

    let active = true;

    loadTemplates().catch((requestError) => {
      // Com a lista do site na tela, uma falha aqui não atrapalha ninguém.
      if (active && cached.length === 0) {
        setError(getRequestErrorMessage(requestError, LOAD_ERROR));
      }
    });

    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  return { templates, loading: false, error, retry };
};

export default useTemplates;
