import api from "./api";

export const assistantService = {
  // modelo: "auto", "promocional", "combo" ou o id de um modelo personalizado.
  // fixos: valores do lote (chamada, rodapé) para os modelos personalizados.
  formatSheet: async (texto, modelo = "auto", fixos) => {
    const response = await api.post('/assistant/format', { texto, modelo, ...(fixos ? { fixos } : {}) });
    return response.data;
  }
};
