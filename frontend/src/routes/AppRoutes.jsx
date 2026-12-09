import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { homeForRole, useAuth } from '../context/AuthContext';
import PageLoader from '../components/PageLoader';
import AdminRoute from './AdminRoute';
import AdminLayout from '../layouts/AdminLayout';
import UserLayout from '../layouts/UserLayout';

// Code-splitting : chaque page est chargée à la demande (chunk dedie).
const Accueil = lazy(() => import('../pages/user/Accueil'));
const UserDashboard = lazy(() => import('../pages/user/Dashboard'));
const Locality = lazy(() => import('../pages/user/Locality'));
const Forecast = lazy(() => import('../pages/user/Forecast'));
const MapPage = lazy(() => import('../pages/user/MapPage'));
const Analysis = lazy(() => import('../pages/user/Analysis'));
const Favorites = lazy(() => import('../pages/user/Favorites'));
const Assistant = lazy(() => import('../pages/user/Assistant'));
const UserNotifications = lazy(() => import('../pages/user/Notifications'));
const UserProfile = lazy(() => import('../pages/user/Profile'));
const UserSettings = lazy(() => import('../pages/user/Settings'));
const AdminLogin = lazy(() => import('../pages/admin/AdminLogin'));
const Dashboard = lazy(() => import('../pages/admin/Dashboard'));
const Users = lazy(() => import('../pages/admin/Users'));
const Provinces = lazy(() => import('../pages/admin/Provinces'));
const Communes = lazy(() => import('../pages/admin/Communes'));
const Localities = lazy(() => import('../pages/admin/Localities'));
const WeatherMonitoring = lazy(() => import('../pages/admin/WeatherMonitoring'));
const Forecasts = lazy(() => import('../pages/admin/Forecasts'));
const AIAnalysis = lazy(() => import('../pages/admin/AIAnalysis'));
const Settings = lazy(() => import('../pages/admin/Settings'));
const Alerts = lazy(() => import('../pages/admin/Alerts'));
const Notifications = lazy(() => import('../pages/admin/Notifications'));
const Chat = lazy(() => import('../pages/admin/Chat'));
const Profile = lazy(() => import('../pages/admin/Profile'));
const History = lazy(() => import('../pages/admin/History'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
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
    </Suspense>
  );
}

/** Redirige l'utilisateur connecté vers SA page d'accueil, sinon vers le login. */
function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? homeForRole(user.role) : '/admin/login'} replace />;
}
