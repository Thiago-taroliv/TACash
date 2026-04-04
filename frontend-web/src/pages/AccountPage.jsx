import { useState, useEffect } from 'react';
import { User, Mail, Save, ShieldCheck, QrCode, ShieldAlert, CheckCircle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function AccountPage() {
  const { user, login } = useAuth(); // Dependendo da implementação, login pode atualizar context
  const [form, setForm] = useState({ name: '', email: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError]     = useState('');

  useEffect(() => {
    api.get('/finance/account')
      .then(res => setForm({ name: res.data.account.name, email: res.data.account.email }))
      .catch(() => setError('Erro ao carregar dados da conta.'))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.put('/finance/account', form);
      setSuccess('Conta atualizada com sucesso!');
      // Atualiza os dados no AuthContext se existirem lá
      if (user) {
        // Se a função context permitir atualizar os dados salvos globalmente de forma simples
        // isso depende da auth context existente, por ora basta a mensagem de sucesso.
      }
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao atualizar a conta.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="page-loading">Carregando dados da conta...</div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Minha Conta</h2>
          <p className="page-subtitle">Gerencie suas informações de acesso</p>
        </div>
      </div>

      {error   && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      <div className="card" style={{ maxWidth: '600px' }}>
        <p className="card-label">Dados Pessoais</p>
        
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          <div className="form-field">
            <label className="form-label" htmlFor="acc-name">Nome Completo</label>
            <div className="input-prefix-wrap">
              <span className="input-prefix"><User size={16} /></span>
              <input
                id="acc-name"
                className="form-input input-with-prefix"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="acc-email">E-mail</label>
            <div className="input-prefix-wrap">
              <span className="input-prefix"><Mail size={16} /></span>
              <input
                id="acc-email"
                type="email"
                className="form-input input-with-prefix"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="info-note" style={{ marginTop: '0.5rem' }}>
            <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: '0.1rem', color: 'var(--primary)' }} />
            <p>Seus dados são protegidos e não serão compartilhados com terceiros.</p>
          </div>

          <div style={{ marginTop: '0.5rem' }}>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Salvando...' : <><Save size={16} /> Atualizar dados</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
