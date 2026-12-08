import { createContext, useContext, useState } from 'react';
import * as authService from '../services/authService';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

/** Page d'accueil selon le rôle : admin → /admin, sinon → /user (espace utilisateur simple). */
export const homeForRole = (role) => (role === 'admin' ? '/admin' : '/user');

const readUser = () => {
  try { 
    return JSON.parse(localStorage.getItem('user'));

   } 
  catch { return null; }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);

  // Connexion ouverte à tous les rôles (admin / user) : c'est la redirection
  // après connexion qui diffère (voir homeForRole).
  const login = async (email, password) => {
    const { token, user } = await authService.login(email, password);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
    return user;
  };

  // Inscription publique : crée un compte utilisateur simple et connecte.
  const register = async (full_name, email, password) => {
    const { token, user } = await authService.register(full_name, email, password);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
    return user;
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  // Mise a jour du profil dans le contexte + localStorage
  const updateUser = (partial) => {
    const next = { ...user, ...partial };
    localStorage.setItem('user', JSON.stringify(next));
    setUser(next);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}
