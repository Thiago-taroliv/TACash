import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ArrowLeftRight, User, LogOut, Moon, Sun, BrainCircuit, Target, BarChart2, Settings } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

import ConfirmModal from './ConfirmModal';
import PinOverlay from './PinOverlay';

const navItems = [
  { to: '/dashboard',    icon: LayoutDashboard,  label: 'Dashboard'   },
  { to: '/transactions', icon: ArrowLeftRight,    label: 'Transações'  },
  { to: '/profile',      icon: User,              label: 'Planejamento'},
  { to: '/advisor',      icon: BrainCircuit,      label: 'Conselheiro' },
  { to: '/goals',        icon: Target,            label: 'Metas'       },
  { to: '/analysis',     icon: BarChart2,          label: 'Análises'    },
];

export default function Layout({ children }) {
  const { logout, user } = useAuth();
  const { theme, toggle } = useTheme();
  
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <img src="/logo.png" alt="TACash" className="sidebar-logo-img" />
          <span className="sidebar-logo-name">TACash</span>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(({ to, icon: Icon, label }) => (
            <Link
              key={to}
              to={to}
              className={`sidebar-link ${location.pathname === to ? 'active' : ''}`}
            >
              <Icon size={20} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <p className="sidebar-user" style={{ marginBottom: 0 }}>{user?.name || 'Sua Conta'}</p>
            <Link to="/account" style={{ color: 'var(--text-muted)' }} title="Minha Conta">
              <Settings size={15} />
            </Link>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <button onClick={() => setLogoutModalOpen(true)} className="sidebar-logout">
              <LogOut size={16} /> Sair
            </button>
            <button onClick={toggle} className="theme-toggle-btn" title="Alternar tema">
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        {children}
      </main>

      <ConfirmModal
        isOpen={logoutModalOpen}
        title="Sair do sistema"
        message="Deseja realmente sair da sua conta do TACash?"
        confirmText="Sim, Sair"
        onConfirm={handleLogout}
        onCancel={() => setLogoutModalOpen(false)}
      />
      
      {/* Sistema Antibot/Segurança de PIN estilo Whatsapp (Acionado a cada 20 dias) */}
      <PinOverlay />
    </div>
  );
}
