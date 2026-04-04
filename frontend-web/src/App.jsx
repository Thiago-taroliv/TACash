import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import TransactionsPage from './pages/TransactionsPage';
import ProfilePage from './pages/ProfilePage';
import AdvisorPage from './pages/AdvisorPage';
import GoalsPage from './pages/GoalsPage';
import AnalysisPage from './pages/AnalysisPage';
import AccountPage from './pages/AccountPage';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Rotas públicas */}
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/login"    element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Rotas privadas (exigem login) */}
          <Route path="/dashboard" element={
            <PrivateRoute>
              <Layout><DashboardPage /></Layout>
            </PrivateRoute>
          } />

          <Route path="/transactions" element={
            <PrivateRoute>
              <Layout><TransactionsPage /></Layout>
            </PrivateRoute>
          } />

          <Route path="/profile" element={
            <PrivateRoute>
              <Layout><ProfilePage /></Layout>
            </PrivateRoute>
          } />

          <Route path="/account" element={
            <PrivateRoute>
              <Layout><AccountPage /></Layout>
            </PrivateRoute>
          } />

          <Route path="/advisor" element={
            <PrivateRoute>
              <Layout><AdvisorPage /></Layout>
            </PrivateRoute>
          } />

          <Route path="/goals" element={
            <PrivateRoute>
              <Layout><GoalsPage /></Layout>
            </PrivateRoute>
          } />

          <Route path="/analysis" element={
            <PrivateRoute>
              <Layout><AnalysisPage /></Layout>
            </PrivateRoute>
          } />

          {/* Qualquer rota desconhecida vai para login */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
