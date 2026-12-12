import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL ?? 'https://poster-generator-nosy.onrender.com/api';

const api = axios.create({
  baseURL,
  timeout: 90000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Pedidos de PDF chegam como Blob, inclusive os erros: aqui o erro em JSON
// vira objeto de novo, para a mensagem do servidor aparecer na tela.
api.interceptors.response.use(undefined, async (error) => {
  const data = error?.response?.data;

  if (data instanceof Blob && data.type.includes("json")) {
    try {
      error.response.data = JSON.parse(await data.text());
    } catch {
      // Corpo ilegível: segue com a mensagem genérica.
    }
  }

  return Promise.reject(error);
});

export default api;
