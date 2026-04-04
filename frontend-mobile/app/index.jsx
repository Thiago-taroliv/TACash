import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Image } from 'react-native';
import { useAuth } from '../src/contexts/AuthContext';
import { useRouter } from 'expo-router';

const C = {
  bg: '#0F1117', surface: '#1A1D27', primary: '#00BFA5',
  text: '#E8EAF0', muted: '#6B7280', border: 'rgba(255,255,255,0.07)',
  danger: '#FF6B6B',
};

export default function LoginScreen() {
  const { login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin() {
    if (!email || !password) return setError('Preencha os campos obrigatórios.');
    setLoading(true); setError('');
    try {
      await login(email, password);
      router.replace('/(tabs)');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Erro ao conectar. Verifique os dados ou a rede.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={s.container}>
      <View style={s.card}>
        {/* Logo */}
        <View style={s.logoWrap}>
          <Image
            source={require('../assets/images/logo.png')}
            style={s.logoImg}
            resizeMode="contain"
          />
          <Text style={s.title}>TACash</Text>
          <Text style={s.subtitle}>Acesse sua conta</Text>
        </View>

        {error ? <Text style={s.errorText}>{error}</Text> : null}

        <View style={s.formGroup}>
          <Text style={s.label}>E-mail</Text>
          <TextInput
            style={s.input} placeholder="seu@email.com" placeholderTextColor={C.muted}
            keyboardType="email-address" autoCapitalize="none"
            value={email} onChangeText={setEmail}
          />
        </View>

        <View style={s.formGroup}>
          <Text style={s.label}>Senha</Text>
          <TextInput
            style={s.input} placeholder="••••••••" placeholderTextColor={C.muted}
            secureTextEntry value={password} onChangeText={setPassword}
          />
        </View>

        <TouchableOpacity style={s.btn} onPress={handleLogin} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Entrar</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 16 },
  card: {
    backgroundColor: C.surface, borderRadius: 20, borderWidth: 1, borderColor: C.border,
    padding: 28, width: '100%', maxWidth: 400,
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 20,
  },
  logoWrap: { alignItems: 'center', marginBottom: 28, gap: 6 },
  logoImg: { width: 64, height: 64, borderRadius: 14, marginBottom: 4 },
  title: { fontSize: 26, fontWeight: '800', color: C.primary, letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: C.muted },
  errorText: {
    color: '#c0392b', marginBottom: 12, backgroundColor: 'rgba(255,107,107,0.1)',
    padding: 10, borderRadius: 10, fontSize: 13, borderWidth: 1, borderColor: 'rgba(255,107,107,0.3)',
  },
  formGroup: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: C.muted, marginBottom: 6 },
  input: {
    backgroundColor: C.bg, borderWidth: 1.5, borderColor: C.border,
    borderRadius: 10, padding: 13, color: C.text, fontSize: 15,
  },
  btn: {
    backgroundColor: C.primary, borderRadius: 10, padding: 15,
    alignItems: 'center', marginTop: 8,
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
