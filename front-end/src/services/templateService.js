import api from "./api";

export const templateService = {
  list: async () => {
    const response = await api.get('/posters/templates');
    return response.data;
  },

  generate: async (templateId, sheet) => {
    const response = await api.post(`/posters/custom/${encodeURIComponent(templateId)}`, { sheet });
    return response.data;
  }
};
