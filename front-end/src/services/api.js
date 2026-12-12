import axios from 'axios';

// Backend de produção (projeto da Vercel), usado quando VITE_API_URL não vem no build.
// Ele só aceita o front de produção (CORS_ORIGIN): previews e o dev local precisam
// de VITE_API_URL próprio, ou os pedidos são recusados.
const DEFAULT_API_URL = 'https://poster-generator-37ch.vercel.app/api';

// As rotas do backend ficam sob /api. A variável pode vir com ou sem esse
// sufixo e com barra no fim: sem ele, todo pedido daria 404.
const apiBaseUrl = (url) => {
  const base = (url || DEFAULT_API_URL).trim().replace(/\/+$/, '');

  return base.toLowerCase().endsWith('/api') ? base : `${base}/api`;
};

const baseURL = apiBaseUrl(import.meta.env.VITE_API_URL);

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
