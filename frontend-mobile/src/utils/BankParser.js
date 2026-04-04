/**
 * Motor de Inteligência TACash para leitura de notificações
 */

const NUBANK_PACKAGE = 'com.nu.production';
const VR_PACKAGE = 'com.vr.vr_beneficios'; // Nome padrão provável para VR Benefícios (SuperApp VR)

export const parseNotification = (notification) => {
  const { app, title, text, postTime } = notification;
  
  // Limpeza básica de texto
  const cleanText = text?.replace(/\n/g, ' ').trim() || '';
  const cleanTitle = title?.trim() || '';

  // 1. Extração de Valor (R$)
  // Procura por R$ seguido de números, vírgulas e pontos
  const amountMatch = cleanText.match(/R\$\s?([0-9.,]+)/) || cleanText.match(/([0-9.,]+)\s?R\$/);
  let amount = 0;
  if (amountMatch) {
    const valStr = amountMatch[1].replace(/\./g, '').replace(',', '.');
    amount = parseFloat(valStr);
  }

  if (!amount || isNaN(amount)) return null;

  let type = 'expense';
  let category = 'Geral';
  let description = cleanTitle || 'Transação Automática';

  // 2. Lógica por Aplicativo
  // --- NUBANK ---
  if (app === NUBANK_PACKAGE) {
    if (cleanText.includes('recebeu') || cleanText.includes('entrada')) {
      type = 'income';
      category = 'Transferência';
      description = `Pix Recebido - ${cleanText.split('de')?.[1]?.trim() || 'Desconhecido'}`;
    } else if (cleanText.includes('Compra') || cleanText.includes('enviada') || cleanText.includes('pago')) {
      type = 'expense';
      if (cleanText.includes('aprovada em')) {
        description = cleanText.split('em')?.[1]?.trim() || 'Compra Nubank';
      } else if (cleanText.includes('enviada para')) {
        description = `Pix Enviado - ${cleanText.split('para')?.[1]?.trim() || 'Desconhecido'}`;
      }
    }
  } 
  
  // --- VR APP / SUPERAPP VR ---
  else if (app.includes('vr') || app.includes('beneficios')) {
    if (cleanText.includes('Crédito') || cleanText.includes('recebido')) {
      type = 'income';
      category = 'V.A / V.R';
      description = 'Recarga VR';
    } else {
      type = 'expense';
      category = 'Alimentação';
      description = cleanText.split('no')?.[1]?.trim() || cleanText.split('em')?.[1]?.trim() || 'Gasto VR';
    }
  }

  // 3. Fallback Genérico (Para outros bancos se o usuário ativar)
  else {
    if (cleanText.includes('recebido') || cleanText.includes('transferência de')) {
      type = 'income';
    } else {
      type = 'expense';
    }
    description = cleanText;
  }

  return {
    title: description.substring(0, 50),
    amount: amount,
    type: type,
    category: category,
    date: new Date(postTime || Date.now()).toISOString(),
    source: 'android_notification',
    app_source: app
  };
};
