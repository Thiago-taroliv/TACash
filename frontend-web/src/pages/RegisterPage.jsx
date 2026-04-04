import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserPlus, CheckCircle2, ShieldCheck, KeyRound } from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate      = useNavigate();

  const [step, setStep]         = useState(1);
  const [name, setName]         = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin]           = useState('');
  const [error, setError]       = useState('');
  const [success, setSuccess]   = useState('');
  const [loading, setLoading]   = useState(false);
  
  const pinInputRef = useRef(null);

  // Validações de Força da Senha
  const hasMinLength = password.length >= 6;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasSpecial = /[!@#$%^&*.,()_+=[\]{}|\\:;"'<>\-/?]/.test(password);
  const isPasswordValid = hasMinLength && hasUpperCase && hasSpecial;

  // Cor da borda dinâmica
  const passwordBorderColor = password.length === 0 ? 'var(--border)' : isPasswordValid ? 'var(--color-success)' : 'var(--color-danger)';

  useEffect(() => { if (step === 2 && pinInputRef.current) pinInputRef.current.focus(); }, [step]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (step === 1) {
      if (!isPasswordValid) return setError('Cumpra as exigências da senha antes de prosseguir.');
      setError('');
      setStep(2);
      return;
    }

    // Step 2 submit
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      if (pin.length !== 6) return setError('O PIN deve conter exatamente 6 números.');
      await register(name, email, password, pin);
      setSuccess('Conta e Segurança (PIN) configuradas! Redirecionando...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao criar conta. Tente novamente.');
      setStep(1); // volta pro step 1 se der erro de email
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-bg">
      <div className="auth-card">
        <div className="auth-logo">
          <img src="/logo.png" alt="TACash" className="auth-logo-img" />
          <h1 className="auth-title">TACash</h1>
          <p className="auth-subtitle">Crie sua conta gratuita</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error   && <div className="alert-error">{error}</div>}
          {success && <div className="alert-success">{success}</div>}

          {step === 1 ? (
            <>
              <div className="form-group">
                <label className="form-label">Nome</label>
                <input id="name" type="text" className="form-input" placeholder="Seu nome" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>

              <div className="form-group">
                <label className="form-label">E-mail</label>
                <input id="register-email" type="email" className="form-input" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>

              <div className="form-group">
                <label className="form-label">Crie sua Senha Principal</label>
                <input
                  id="register-password"
                  type="password"
                  className="form-input"
                  style={{ borderColor: passwordBorderColor, outlineColor: passwordBorderColor }}
                  placeholder="Sua senha secreta..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                
                {/* Validador UI Real-Time */}
                <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.75rem' }}>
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

              <button type="submit" className="btn-primary" disabled={loading || !isPasswordValid} style={{ opacity: isPasswordValid ? 1 : 0.6 }}>
                Próximo passo
              </button>

              <p className="auth-footer" style={{ marginTop: '1rem' }}>
                Já tem conta? <Link to="/login" className="auth-link">Fazer login</Link>
              </p>
            </>
          ) : (
            <div style={{ textAlign: 'center' }}>
              <ShieldCheck size={40} color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
              <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Crie seu PIN de Segurança</h3>
              <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Digite um código de 6 números. O TACash usará ele de tempos em tempos para bloquear o app e garantir que é você.
              </p>
              
              <div className="form-group">
                <input
                  ref={pinInputRef}
                  type="text" className="form-input" placeholder="Ex: 123456"
                  style={{ textAlign: 'center', letterSpacing: '0.5rem', fontSize: '1.2rem', fontWeight: 'bold' }}
                  value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} required
                />
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="button" className="btn-ghost" onClick={() => setStep(1)} style={{ flex: 1 }}>Voltar</button>
                <button type="submit" className="btn-primary" disabled={loading || pin.length < 6} style={{ flex: 2 }}>
                  {loading ? 'Finalizando...' : <><KeyRound size={16}/> Salvar e Criar Conta</>}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
