import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2, ArrowLeft } from 'lucide-react';
import api from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/forgot-password', { email });
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao enviar e-mail. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-bg">
      <div className="auth-card">
        <h2 className="auth-title">Recuperação de Senha</h2>
        
        {success ? (
          <div style={{ textAlign: 'center' }}>
            <CheckCircle2 size={40} color="var(--color-success)" style={{ margin: '0 auto 1rem' }} />
            <p className="auth-subtitle" style={{ marginBottom: '1.5rem', color: 'var(--text)' }}>
              Se o e-mail <strong>{email}</strong> existir na nossa base, um link de recuperação foi enviado para ele.
            </p>
            <p className="auth-subtitle" style={{ fontSize: '0.85rem' }}>
              Olhe também na caixa de Spam. O link expira em 1 hora.
            </p>
            <Link to="/login" className="btn-primary" style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'center', textDecoration: 'none' }}>
              Voltar para o Login
            </Link>
          </div>
        ) : (
          <>
            <p className="auth-subtitle">Digite o seu e-mail cadastrado e enviaremos um link para criar uma nova senha.</p>

            {error && <div className="alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="form-field">
                <label className="form-label">E-mail conectado à conta</label>
                <div className="input-prefix-wrap">
                  <span className="input-prefix"><Mail size={16} /></span>
                  <input
                    type="email"
                    className="form-input input-with-prefix"
                    placeholder="voce@email.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Processando...' : 'Enviar Link Válido'}
              </button>
            </form>

            <p className="auth-footer" style={{ marginTop: '1.5rem' }}>
              Lembrou sua senha? <Link to="/login">Faça Login</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
