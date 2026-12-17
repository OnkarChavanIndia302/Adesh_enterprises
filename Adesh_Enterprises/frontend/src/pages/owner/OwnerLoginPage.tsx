import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { HardHat, Lock, Mail, ArrowLeft } from 'lucide-react';
import { api } from '../../api/client';
import { useApp } from '../../context/AppContext';

export const OwnerLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginOwner } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/login', { email, password });
      loginOwner(res.data.token, res.data.user);
      navigate('/owner/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#14283F] px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#F28C28]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Client Website
        </Link>

        <div className="mt-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#14283F] text-[#F28C28]">
            <HardHat className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-extrabold text-[#14283F]">Owner & Admin Portal</h1>
            <p className="text-xs text-slate-500">Adesh Enterprises Restricted Access</p>
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Admin Email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                required
                type="email"
                className="input-field pl-10"
                placeholder="admin@adeshenterprises.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                required
                type="password"
                className="input-field pl-10"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? 'Authenticating...' : 'Sign In to Owner Dashboard'}
          </button>
        </form>

        <p className="mt-6 text-center text-[11px] text-slate-400">
          Public registration is disabled. Authorized personnel only.
        </p>
      </div>
    </div>
  );
};
