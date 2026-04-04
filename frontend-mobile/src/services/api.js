import axios from 'axios';

// ⚠️ IMPORTANTE: Estamos apontando diretamente para o Backend em Produção (Vercel)
const api = axios.create({
  baseURL: `https://ta-cash-arb2u26ya-thiagos-projects-1cf47458.vercel.app/api`, 
});

export default api;
