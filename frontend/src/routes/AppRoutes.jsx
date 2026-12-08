import { Navigate, Route, Routes } from 'react-router-dom';
import { homeForRole, useAuth } from '../context/AuthContext';
import AdminRoute from './AdminRoute';
import AdminLayout from '../layouts/AdminLayout';
import UserLayout from '../layouts/UserLayout';
import Accueil from '../pages/user/Accueil';
import UserDashboard from '../pages/user/Dashboard';
import Locality from '../pages/user/Locality';
import Forecast from '../pages/user/Forecast';
import MapPage from '../pages/user/MapPage';
import Analysis from '../pages/user/Analysis';
import Favorites from '../pages/user/Favorites';
import Assistant from '../pages/user/Assistant';
import UserNotifications from '../pages/user/Notifications';
import UserProfile from '../pages/user/Profile';
import UserSettings from '../pages/user/Settings';
import AdminLogin from '../pages/admin/AdminLogin';
import Dashboard from '../pages/admin/Dashboard';
import Users from '../pages/admin/Users';
import Provinces from '../pages/admin/Provinces';
import Communes from '../pages/admin/Communes';
import Localities from '../pages/admin/Localities';
import WeatherMonitoring from '../pages/admin/WeatherMonitoring';
import Forecasts from '../pages/admin/Forecasts';
import AIAnalysis from '../pages/admin/AIAnalysis';
import Settings from '../pages/admin/Settings';
import Alerts from '../pages/admin/Alerts';
import Notifications from '../pages/admin/Notifications';
import Chat from '../pages/admin/Chat';
import Profile from '../pages/admin/Profile';
import History from '../pages/admin/History';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="users" element={<Users />} />
          <Route path="provinces" element={<Provinces />} />
          <Route path="communes" element={<Communes />} />
          <Route path="localities" element={<Localities />} />
          <Route path="weather" element={<WeatherMonitoring />} />
          <Route path="forecasts" element={<Forecasts />} />
          <Route path="ai" element={<AIAnalysis />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="chat" element={<Chat />} />
          <Route path="history" element={<History />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Route>
      {/* ---------------- Espace utilisateur simple ---------------- */}
      <Route path="/user" element={<UserLayout />}>
        <Route index element={<Accueil />} />
        <Route path="tableau-de-bord" element={<UserDashboard />} />
        <Route path="localites" element={<Locality />} />
        <Route path="previsions" element={<Forecast />} />
        <Route path="carte" element={<MapPage />} />
        <Route path="analyse-ia" element={<Analysis />} />
        <Route path="favoris" element={<Favorites />} />
        <Route path="assistant" element={<Assistant />} />
        <Route path="notifications" element={<UserNotifications />} />
        <Route path="profil" element={<UserProfile />} />
        <Route path="parametres" element={<UserSettings />} />
      </Route>

      {/* Route inconnue : selon le rôle connecté (admin → /admin, user → /user),
          sinon page de connexion (qui redirigera à son tour selon le rôle). */}
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}

/** Redirige l'utilisateur connecté vers SA page d'accueil, sinon vers le login. */
function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? homeForRole(user.role) : '/admin/login'} replace />;
}
