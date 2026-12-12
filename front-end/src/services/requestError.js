const DEFAULT_MESSAGE = "Erro ao criar cartaz. Por favor, tente novamente.";
const RATE_LIMIT_MESSAGE = "Muitos pedidos em pouco tempo. Aguarde um minuto e tente novamente.";

export const getRequestErrorMessage = (error, fallback = DEFAULT_MESSAGE) => {
  if (error?.code === "ECONNABORTED") {
    return "O servidor demorou demais para responder. Tente novamente em alguns instantes.";
  }

  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  // O limite do Firewall da Vercel responde 429 antes do servidor, num formato
  // próprio ({ error: { message } }), sem a mensagem em português.
  if (error?.response?.status === 429) {
    return RATE_LIMIT_MESSAGE;
  }

  if (error?.response) {
    return fallback;
  }

  if (error?.request) {
    return "Não foi possível falar com o servidor. Verifique sua conexão e tente novamente.";
  }

  return fallback;
};
