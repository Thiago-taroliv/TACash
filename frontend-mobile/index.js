import { registerRootComponent } from 'expo';
import { ExpoRoot } from 'expo-router';
import RNAndroidNotificationListener from 'react-native-android-notification-listener';
import { handleBackgroundNotification } from './src/services/NotificationSync';

// Registra o listener de notificações de forma global e persistente (Background)
// Nota: Isso só funcionará em builds nativos (Development Build / APK)
try {
  RNAndroidNotificationListener.setNotificationListener(handleBackgroundNotification);
} catch (e) {
  console.log('Notification listener setup failed (probably not on Android or native build)');
}

// Ponto de entrada padrão do Expo Router
export function App() {
  const ctx = require.context('./app');
  return <ExpoRoot context={ctx} />;
}

registerRootComponent(App);
