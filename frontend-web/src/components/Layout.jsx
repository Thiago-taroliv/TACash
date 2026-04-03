import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ArrowLeftRight, User, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const navItems = [
  { to: '/dashboard',    icon: LayoutDashboard,  label: 'Dashboard'   },
  { to: '/transactions', icon: ArrowLeftRight,    label: 'Transações'  },
  { to: '/profile',      icon: User,              label: 'Perfil'      },
];

export default function Layout({ children }) {
  const { logout, user } = useAuth();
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
          <p className="sidebar-user">{user?.name}</p>
          <button id="btn-logout" className="sidebar-logout" onClick={handleLogout}>
            <LogOut size={16} /> Sair
          </button>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
