import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { UserPrefsProvider } from './context/UserPrefsContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <UserPrefsProvider>
          <AppRoutes />
        </UserPrefsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
