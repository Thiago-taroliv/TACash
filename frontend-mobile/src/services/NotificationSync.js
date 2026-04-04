import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseNotification } from '../utils/BankParser';
import api from './api';

const SYNC_ENABLED_KEY = '@tacash_auto_sync_enabled';

/**
 * Função processadora de notificações (Background Headless Task)
 */
export const handleBackgroundNotification = async (notification) => {
  try {
    // 1. Verificar se a sincronização está ativa nas configurações
    const isEnabled = await AsyncStorage.getItem(SYNC_ENABLED_KEY);
    if (isEnabled !== 'true') return;

    // 2. Tentar interpretar a notificação
    const transactionData = parseNotification(notification);
    if (!transactionData) return;

    // 3. Enviar para a API
    // Nota: Em background, precisamos garantir que o token de auth esteja disponível.
    // O axios/api.js deve estar configurado para carregar o token automaticamente do SecureStore.
    await api.post('/transactions', transactionData);

    // 4. Feedback Visual/Tátil (Apenas se o app estiver em primeiro plano, 
    // mas o Haptics pode funcionar em background em alguns casos/versões)
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    console.log('[TACash AutoSync] Transação capturada:', transactionData.title);
  } catch (error) {
    console.error('[TACash AutoSync] Erro ao processar:', error.message);
  }
};

/**
 * Funções Auxiliares para a UI
 */
export const isSyncEnabled = async () => {
  const val = await AsyncStorage.getItem(SYNC_ENABLED_KEY);
  return val === 'true';
};

export const setSyncEnabled = async (enabled) => {
  await AsyncStorage.setItem(SYNC_ENABLED_KEY, enabled ? 'true' : 'false');
};
