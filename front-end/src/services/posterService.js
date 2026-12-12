import api from "./api";

// As rotas de cartaz devolvem o próprio PDF (um Blob); erros vêm em JSON.
const postForPdf = async (path, data) => {
  const response = await api.post(path, data, { responseType: "blob" });
  return response.data;
};

export const posterService = {
  generateSmallPoster: (data) => postForPdf("/posters/small", data),
  generateBigPoster: (data) => postForPdf("/posters/big", data),
  generateComboPoster: (data) => postForPdf("/posters/combo", data)
};

export { postForPdf };
