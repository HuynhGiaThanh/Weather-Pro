import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authService } from './services/authService';
import { User } from './types';

interface AuthPageProps {
  onLogin: (user: User) => void;
}

export default function AuthPage({ onLogin }: AuthPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isLogin = location.pathname === '/login';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let response;
      if (isLogin) {
        response = await authService.login(username, password);
      } else {
        response = await authService.register(username, password);
      }
      onLogin(response.user);
    } catch (err: any) {
      setError(err.message || 'Đã có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 dark:bg-slate-900 transition-colors duration-300">
      <div className="w-full max-w-md rounded-lg bg-white dark:bg-slate-800 p-8 shadow-md border border-gray-200 dark:border-slate-700">
        <h2 className="mb-6 text-center text-2xl font-bold text-primary">
          {isLogin ? 'Đăng nhập' : 'Đăng ký'}
        </h2>
        {error && <div className="mb-4 text-red-500 text-center text-sm">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Tên đăng nhập</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 dark:border-slate-600 p-2 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary bg-white dark:bg-slate-700 text-gray-900 dark:text-white"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Mật khẩu</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 dark:border-slate-600 p-2 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary bg-white dark:bg-slate-700 text-gray-900 dark:text-white"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-primary py-2 text-white hover:bg-sky-600 transition-colors disabled:opacity-50"
          >
            {loading ? 'Đang xử lý...' : (isLogin ? 'Đăng nhập' : 'Đăng ký')}
          </button>
        </form>
        <div className="mt-4 text-center">
          <button
            onClick={() => { navigate(isLogin ? '/register' : '/login'); setError(''); }}
            className="text-sm text-secondary hover:text-primary"
          >
            {isLogin ? 'Chưa có tài khoản? Đăng ký ngay' : 'Đã có tài khoản? Đăng nhập'}
          </button>
        </div>
      </div>
    </div>
  );
}