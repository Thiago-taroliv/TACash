import axios from 'axios';

// ⚠️ IMPORTANTE: No Mobile com dispositivos físicos, o "localhost" não bate no computador.
// O localhost é o próprio celular!
// Para testar via Wi-Fi (Expo Go), coloque abaixo o IP IPv4 da sua máquina na mesma rede Wi-Fi.
// Você pode descobrir seu IPv4 digitando "ipconfig" no terminal do Windows.
// Exemplo: 'http://192.168.1.15:3333'
const HOST_IP = '192.168.0.19'; // <--- SUBSTITUA PELO SEU IP. 

const api = axios.create({
  baseURL: `http://${HOST_IP}:3333/api`, // Faltava o /api no final!
});

export default api;
