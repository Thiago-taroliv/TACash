import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

// Protege rotas que precisam de login.
// Se o usuário não estiver logado, redireciona para /login.
export default function PrivateRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="page-loading">Carregando...</div>;
  if (!user)   return <Navigate to="/login" replace />;

  return children;
}
