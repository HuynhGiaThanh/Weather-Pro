import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { CloudSun, LogOut, User as UserIcon, Moon, Sun, Thermometer } from 'lucide-react';
import { authService } from '../services/authService';
import { User, TemperatureUnit } from '../types';
import NotificationCenter from './NotificationCenter';
import AIChatAssistant from './AIChatAssistant';

interface LayoutProps {
  children: React.ReactNode;
  user: User | null;
  unit: TemperatureUnit;
  onLogout: () => void;
  onUpdateUser: (user: User) => void;
  onUnitChange: (unit: TemperatureUnit) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, user, unit, onLogout, onUpdateUser, onUnitChange }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const handleLogout = () => {
    authService.logout();
    onLogout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 transition-colors duration-300">
      <header className="bg-white dark:bg-slate-800 shadow-sm sticky top-0 z-50 dark:border-b dark:border-slate-700 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center gap-2 group">
              <CloudSun className="h-8 w-8 text-primary group-hover:scale-110 transition-transform" />
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-blue-600">
                WeatherPro
              </span>
            </Link>

            <nav className="flex items-center gap-2 sm:gap-4">
              <div className="flex items-center bg-slate-100 dark:bg-slate-700 p-1 rounded-full text-sm font-medium">
                <button
                  onClick={() => onUnitChange('C')}
                  className={`px-3 py-1 rounded-full transition-colors ${unit === 'C' ? 'bg-white dark:bg-slate-600 text-primary shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}
                >
                  °C
                </button>
                <button
                  onClick={() => onUnitChange('F')}
                  className={`px-3 py-1 rounded-full transition-colors ${unit === 'F' ? 'bg-white dark:bg-slate-600 text-primary shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}
                >
                  °F
                </button>
              </div>

              <button
                onClick={() => setIsDark(!isDark)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
              >
                {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              {user ? (
                <>
                  <NotificationCenter user={user} onUpdateUser={onUpdateUser} />
                  
                  <div className="hidden md:flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 border-l border-slate-200 dark:border-slate-700 pl-4 ml-2">
                    <UserIcon className="w-4 h-4" />
                    <span>Xin chào, {user.username}</span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors ml-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden sm:inline">Đăng xuất</span>
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-3">
                  <Link
                    to="/login"
                    className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-primary transition-colors"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-sky-600 transition-colors shadow-sm hover:shadow"
                  >
                    Đăng ký
                  </Link>
                </div>
              )}
            </nav>
          </div>
        </div>
      </header>

      <main className="flex-grow container mx-auto px-4 py-8 max-w-7xl">
        <div key={location.pathname} className="animate-in fade-in-from-top-2 duration-500">
          {children}
        </div>
      </main>

      <footer className="bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 mt-auto transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 py-6 text-center text-slate-500 dark:text-slate-400 text-sm">
          <p>© 2025 Huỳnh Gia Thành. Weather Full-stack Project.</p>
        </div>
      </footer>
      <AIChatAssistant unit={unit} />
    </div>
  );
};

export default Layout;