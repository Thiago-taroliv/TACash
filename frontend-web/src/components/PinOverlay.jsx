import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ShieldAlert, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function PinOverlay() {
  const { user, confirmPeriodicPin, logout } = useAuth();
  const navigate = useNavigate();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus();
  }, []);

  // Se não houver usuário ou o usuário não tiver PIN gravado, não exibe
  if (!user || user.hasPin === false) return null;

  // Cálculo rigoroso de expiração do PIN
  const lastVerify = new Date(user.lastPinVerified || 0); 
  const diffTime = Math.abs(new Date() - lastVerify);
  const diffDays = diffTime / (1000 * 60 * 60 * 24);

  // Se verificado a menos de 20 dias, a tela permanece limpa e roda normal
  if (diffDays <= 20) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (pin.length !== 6) return setError('O PIN possui 6 dígitos.');
    setLoading(true);
    setError('');
    try {
      await confirmPeriodicPin(pin);
      // Sucesso: Contexto é reatualizado e este componente sumirá sozinho
    } catch (err) {
      setError(err.response?.data?.error || 'PIN Incorreto. Tente novamente.');
      setPin('');
      if (inputRef.current) inputRef.current.focus();
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  // Se passar nas exclusões, ele bloqueia a tela e congela o Layout
  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'var(--bg)',
      zIndex: 9999, // Superposição superior
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1rem',
      flexDirection: 'column'
    }}>
      <div className="card" style={{ maxWidth: '400px', width: '100%', textAlign: 'center', borderColor: 'var(--primary)', borderWidth: '2px' }}>
        <ShieldAlert size={48} color="var(--primary)" style={{ margin: '0 auto 1.5rem' }} />
        <h2 className="auth-title" style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Segurança Ativa</h2>
        <p className="auth-subtitle" style={{ fontSize: '0.9rem', marginBottom: '1.5rem' }}>
          Para continuar acessando suas finanças, confirme seu PIN de segurança de 6 dígitos.
        </p>

        <form onSubmit={handleSubmit}>
          {error && <div className="alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

          <div className="form-group">
            <input
              ref={inputRef}
              type="password"
              className="form-input"
              style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5rem', fontWeight: 'bold' }}
              placeholder="••••••"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              disabled={loading}
              required
            />
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={loading || pin.length < 6}>
            {loading ? 'Verificando...' : 'Desbloquear Acesso'}
          </button>

          <button type="button" className="btn-ghost" style={{ width: '100%', marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }} onClick={handleLogout}>
            <LogOut size={16} /> Fazer Logout
          </button>
        </form>
      </div>
    </div>
  );
}
