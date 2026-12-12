import { useEffect, useState } from "react";

// Guarda o que a pessoa já fez na aba (rascunhos, resultado do assistente) no
// sessionStorage: recarregar a página não perde nada, e fechar a aba limpa tudo.
// Sem acesso ao sessionStorage (cheio, bloqueado), tudo segue só na memória.

export const SESSION_PREFIX = "cartazes:";

const resolve = (initial) => (typeof initial === "function" ? initial() : initial);

export const readSession = (key) => {
  try {
    const raw = sessionStorage.getItem(key);

    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
};

export const writeSession = (key, value) => {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sem espaço ou bloqueado: o valor continua na tela, só não sobrevive a recarregar.
  }
};

export const clearSession = (prefix) => {
  try {
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith(prefix))
      .forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Nada a limpar.
  }
};

// Como useState, mas o valor volta depois de recarregar a página.
const useSessionState = (key, initial) => {
  const [value, setValue] = useState(() => readSession(key) ?? resolve(initial));

  useEffect(() => {
    writeSession(key, value);
  }, [key, value]);

  return [value, setValue];
};

// Rascunho de um formulário do react-hook-form: volta ao montar e é salvo a cada mudança.
// O reset de "Criar outro cartaz" continua voltando aos valores iniciais do formulário.
export const useFormDraft = (key, { watch, reset }) => {
  useEffect(() => {
    const draft = readSession(key);

    if (draft) {
      reset(draft, { keepDefaultValues: true });
    }
  }, [key, reset]);

  useEffect(() => {
    const subscription = watch((values) => writeSession(key, values));

    return () => subscription.unsubscribe();
  }, [key, watch]);
};

export default useSessionState;
