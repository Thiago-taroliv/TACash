import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Lock, CheckCircle2 } from 'lucide-react';
import api from '../services/api';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  // Se a pessoa cair aqui sem token na barra (ex: /reset-password)
  useEffect(() => {
    if (!token) {
      setError('Link de recuperação inválido ou inexistente.');
    }
  }, [token]);

  // Validações de Força da Senha
  const hasMinLength = password.length >= 6;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasSpecial = /[!@#$%^&*.,()_+=[\]{}|\\:;"'<>\-/?]/.test(password);
  const isPasswordValid = hasMinLength && hasUpperCase && hasSpecial;

  // Cor da borda dinâmica
  const passwordBorderColor = password.length === 0 ? 'var(--border)' : isPasswordValid ? 'var(--color-success)' : 'var(--color-danger)';

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isPasswordValid) return setError('Cumpra os requisitos da senha forte antes de continuar.');

    if (password !== confirmPassword) {
      return setError('As senhas digitadas não conferem.');
    }
    if (password.length < 6) {
      return setError('A nova senha deve ter no mínimo 6 caracteres.');
    }
    if (!/^(?=.*[A-Z])(?=.*[!@#$%^&*.,()_+=[\]{}|\\:;"'<>\-/?]).+$/.test(password)) {
      return setError('A senha deve conter ao menos 1 letra maiúscula e 1 caractere especial.');
    }

    setLoading(true);
    setError('');
    
    try {
      await api.post('/auth/reset-password', { token, newPassword: password });
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Não foi possível redefinir a senha. O token expirou.');
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="auth-bg">
        <div className="auth-card">
          <h2 className="auth-title">Recuperação Falhou</h2>
          <div className="alert-error" style={{ marginBottom: '1rem' }}>{error}</div>
          <Link to="/forgot-password" style={{ color: 'var(--primary)', textDecoration: 'underline' }}>Solicitar outro e-mail</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-bg">
      <div className="auth-card">
        <h2 className="auth-title">Configurar Nova Senha</h2>
        
        {success ? (
          <div style={{ textAlign: 'center' }}>
            <CheckCircle2 size={40} color="var(--color-success)" style={{ margin: '0 auto 1rem' }} />
            <p className="auth-subtitle" style={{ marginBottom: '1.5rem', color: 'var(--text)' }}>
              Senha alterada com total segurança! O token foi destruído.
            </p>
            <button className="btn-primary" onClick={() => navigate('/login')} style={{ width: '100%', marginTop: '1rem' }}>
              Acessar minha conta
            </button>
          </div>
        ) : (
          <>
            <p className="auth-subtitle">Crie uma nova senha forte para proteger sua vida financeira.</p>

            {error && <div className="alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="form-field">
                <label className="form-label">Nova Senha</label>
                <div className="input-prefix-wrap">
                  <span className="input-prefix"><Lock size={16} /></span>
                  <input
                    type="password"
                    className="form-input input-with-prefix"
                    style={{ borderColor: passwordBorderColor, outlineColor: passwordBorderColor }}
                    placeholder="Min. 6 caracteres"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                  />
                </div>
                
                {/* Validador UI Real-Time */}
                <div style={{ marginTop: '0.6rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: hasMinLength ? 'var(--color-success)' : 'var(--text-muted)' }}>
                    <CheckCircle2 size={14} /> Mínimo de 6 caracteres
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: hasUpperCase ? 'var(--color-success)' : 'var(--text-muted)' }}>
                    <CheckCircle2 size={14} /> Pelo menos 1 letra maiúscula
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: hasSpecial ? 'var(--color-success)' : 'var(--text-muted)' }}>
                    <CheckCircle2 size={14} /> Pelo menos 1 caractere especial (!, @, #, $, *, etc)
                  </div>
                </div>
              </div>

              <div className="form-field" style={{ marginTop: '1rem' }}>
                <label className="form-label">Confirmar Senha</label>
                <div className="input-prefix-wrap">
                  <span className="input-prefix"><Lock size={16} /></span>
                  <input
                    type="password"
                    className="form-input input-with-prefix"
                    placeholder="Repita sua senha"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary" disabled={loading || !isPasswordValid} style={{ marginTop: '1rem', opacity: isPasswordValid ? 1 : 0.6 }}>
                {loading ? 'Salvando Senha...' : 'Criar Nova Senha e Entrar'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
