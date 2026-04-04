import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Eye, EyeOff, LogIn, Lock, ShieldCheck } from 'lucide-react';

export default function LoginPage() {
  const { login, verify2FALogin } = useAuth();
  const navigate  = useNavigate();

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao fazer login. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-bg">
      <div className="auth-card">
        {/* Logo */}
        <div className="auth-logo">
          <img src="/logo.png" alt="TACash" className="auth-logo-img" />
          <h1 className="auth-title">TACash</h1>
          <p className="auth-subtitle">Acesse sua conta</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="alert-error">{error}</div>}

          <div className="form-group">
            <label className="form-label">E-mail</label>
            <input
              id="email" type="email" className="form-input" placeholder="seu@email.com"
              value={email} onChange={(e) => setEmail(e.target.value)} required
            />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <label className="form-label">Senha</label>
              <Link to="/forgot-password" style={{ fontSize: '0.8rem', color: 'var(--primary)', textDecoration: 'none' }}>Esqueceu sua senha?</Link>
            </div>
            <div className="input-icon-wrap">
              <input
                id="password" type={showPass ? 'text' : 'password'} className="form-input" placeholder="••••••••"
                value={password} onChange={(e) => setPassword(e.target.value)} required
              />
              <button type="button" className="input-icon-btn" onClick={() => setShowPass(!showPass)} tabIndex={-1}>
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button id="btn-login" type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Entrando...' : <><LogIn size={18} /> Entrar</>}
          </button>
        </form>

        <p className="auth-footer" style={{ marginTop: '1.5rem' }}>
          Não tem uma conta? <Link to="/register" className="auth-link">Criar conta</Link>
        </p>
      </div>
    </div>
  );
}
