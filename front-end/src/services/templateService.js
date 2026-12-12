import api from "./api";
import { postForPdf } from "./posterService";

export const templateService = {
  list: async () => {
    const response = await api.get('/posters/templates');
    return response.data;
  },

  generate: (templateId, sheet) => postForPdf(`/posters/custom/${encodeURIComponent(templateId)}`, { sheet })
};
