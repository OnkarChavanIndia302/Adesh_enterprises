import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { CompanySettings } from '../types';

interface AdminUser {
  id: number;
  full_name: string;
  email: string;
  role: string;
}

interface AppContextType {
  settings: CompanySettings;
  refreshSettings: () => Promise<void>;
  adminUser: AdminUser | null;
  token: string | null;
  loginOwner: (token: string, user: AdminUser) => void;
  logoutOwner: () => void;
}

const DEFAULT_SETTINGS: CompanySettings = {
  company_name: 'Adesh Enterprises',
  tagline: 'Building Your Dreams With Quality & Trust.',
  phone_primary: '+91 98230 45120',
  phone_secondary: '+91 94221 78900',
  whatsapp_number: '919823045120',
  email: 'info@adeshenterprises.com',
  office_address: 'Plot No. 14, Shree Arcade, Station Road, Maharashtra, India',
  working_hours: 'Mon - Sat: 9:00 AM - 7:00 PM',
  years_experience: 14,
  projects_completed: 240,
  skilled_workers: 180,
  happy_clients: 215
};

const AppContext = createContext<AppContextType>({
  settings: DEFAULT_SETTINGS,
  refreshSettings: async () => {},
  adminUser: null,
  token: null,
  loginOwner: () => {},
  logoutOwner: () => {}
});

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<CompanySettings>(DEFAULT_SETTINGS);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('adesh_owner_token'));
  const [adminUser, setAdminUser] = useState<AdminUser | null>(() => {
    const raw = localStorage.getItem('adesh_owner_user');
    return raw ? JSON.parse(raw) : null;
  });

  const refreshSettings = async () => {
    try {
      const res = await api.get('/public/settings');
      if (res.data?.data && Object.keys(res.data.data).length > 0) {
        setSettings(res.data.data);
      }
    } catch (_) {
      // Fallback to default branding
    }
  };

  useEffect(() => {
    refreshSettings();
  }, []);

  const loginOwner = (newToken: string, user: AdminUser) => {
    localStorage.setItem('adesh_owner_token', newToken);
    localStorage.setItem('adesh_owner_user', JSON.stringify(user));
    setToken(newToken);
    setAdminUser(user);
  };

  const logoutOwner = () => {
    localStorage.removeItem('adesh_owner_token');
    localStorage.removeItem('adesh_owner_user');
    setToken(null);
    setAdminUser(null);
  };

  return (
    <AppContext.Provider value={{ settings, refreshSettings, adminUser, token, loginOwner, logoutOwner }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
