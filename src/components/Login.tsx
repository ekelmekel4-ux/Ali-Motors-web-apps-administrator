import React, { useState } from 'react';
import { Lock, User, AlertCircle, Eye, EyeOff, Wrench } from 'lucide-react';
import logoEmblem from '../assets/logo_emblem.png';
import logoText from '../assets/logo_text.png';
import loginBg from '../assets/login_bg.png';
import Gear3D from './Gear3D';
import { auth } from '../services/auth';
import { APP_VERSION } from '../release';
import { openReleaseNotes } from './VersionUpdatePopup';

interface LoginProps {
  onLoginSuccess: (session: { username: string; role: 'administrator' | 'view-only' }) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // 3D Card Tilt State
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const box = card.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5; // range: -0.5 to 0.5
    const y = (e.clientY - box.top) / box.height - 0.5; // range: -0.5 to 0.5
    setTilt({ x: x * 12, y: y * -12 }); // tilt up to 12 degrees
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const email = username.trim().toLowerCase();
    try {
      if (mode === 'signup') {
        const res: any = await auth.signUp.email({
          email,
          password,
          name: email.split('@')[0],
        });
        if (res?.error) {
          setError(res.error.message || 'Gagal mendaftar. Coba lagi.');
          setIsLoading(false);
          return;
        }
      } else {
        const res: any = await auth.signIn.email({ email, password });
        if (res?.error) {
          setError(res.error.message || 'Email atau password salah.');
          setIsLoading(false);
          return;
        }
      }
      onLoginSuccess({ username: email, role: 'view-only' });
    } catch (err: any) {
      setError(err?.message || 'Terjadi kesalahan. Coba lagi.');
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden font-sans bg-cover bg-center"
      style={{ backgroundImage: `linear-gradient(rgba(255, 255, 255, 0.72), rgba(243, 238, 238, 0.85)), url(${loginBg})` }}
    >
      {/* 3D Wireframe Gear Animation Background */}
      <div className="absolute inset-0 z-0">
        <Gear3D speed={0.8} size={1} color="rgba(220, 38, 38, 0.15)" nodeColor="rgba(220, 38, 38, 0.25)" />
      </div>

      <div className="w-full max-w-md z-10 space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center animate-in fade-in slide-in-from-top-6 duration-500">
          <div className="flex items-center gap-3 bg-white/90 backdrop-blur-md px-5 py-3.5 rounded-2xl shadow-xl border border-white/60">
            <img
              src={logoEmblem}
              alt="ALI MOTOR Emblem"
              className="h-9 w-auto object-contain"
            />
            <div className="w-[2px] h-8 bg-slate-200"></div>
            <img
              src={logoText}
              alt="ALI MOTOR"
              className="h-6 w-auto object-contain"
            />
          </div>
          <span className="text-[10px] font-extrabold text-red-650 uppercase tracking-widest mt-3.5 bg-red-50/70 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-red-200/50">
            Sistem Administrasi Bengkel
          </span>
        </div>

        {/* 3D Tilting Login Form Card */}
        <div
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{
            transform: `perspective(1000px) rotateX(${tilt.y}deg) rotateY(${tilt.x}deg)`,
            transition: 'transform 0.1s ease-out, box-shadow 0.2s ease',
          }}
          className="bg-white/80 backdrop-blur-xl border border-white/60 rounded-3xl p-8 shadow-[0_20px_50px_rgba(0,0,0,0.05)] hover:shadow-[0_25px_60px_rgba(220,38,38,0.08)] animate-in fade-in slide-in-from-bottom-8 duration-500 delay-100 relative overflow-hidden group/card"
        >
          {/* Top red brand bar indicator */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-600 to-rose-600"></div>

          <div className="mb-6 space-y-1">
            <div className="flex items-center gap-2 text-slate-800">
              <Wrench size={18} className="text-red-600 animate-spin-slow" />
              <h2 className="text-xl font-extrabold tracking-tight text-slate-800">
                {mode === 'signin' ? 'Masuk Aplikasi' : 'Daftar Akun Baru'}
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              {mode === 'signin'
                ? 'Masukkan email dan password akun Anda untuk mengakses sistem manajemen bengkel.'
                : 'Buat akun dengan email dan password. Akun pertama otomatis menjadi administrator.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Input */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Email Akun
              </label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-red-600 transition-colors">
                  <User size={16} />
                </div>
                <input
                  type="email"
                  required
                  disabled={isLoading}
                  placeholder="Contoh: nama@email.com"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-white/60 border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-red-500/50 focus:ring-2 focus:ring-red-500/10 transition-all font-medium disabled:opacity-50"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Password
              </label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-red-600 transition-colors">
                  <Lock size={16} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  disabled={isLoading}
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/60 border border-slate-200 rounded-2xl pl-11 pr-12 py-3 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-red-500/50 focus:ring-2 focus:ring-red-500/10 transition-all font-medium disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-start gap-2 bg-rose-50 border border-rose-100 text-rose-700 p-3 rounded-2xl text-xs animate-shake">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span className="font-semibold">{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 active:scale-[0.98] disabled:from-slate-350 disabled:to-slate-400 text-white rounded-2xl text-sm font-bold shadow-lg shadow-red-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:pointer-events-none"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Memproses...</span>
                </>
              ) : (
                <span>{mode === 'signin' ? 'Masuk Sekarang' : 'Daftar Sekarang'}</span>
              )}
            </button>

            {/* Toggle masuk / daftar */}
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setMode(mode === 'signin' ? 'signup' : 'signin');
                setError('');
              }}
              className="w-full text-center text-xs font-semibold text-slate-500 hover:text-red-600 transition-colors cursor-pointer disabled:opacity-50"
            >
              {mode === 'signin' ? 'Belum punya akun? Daftar di sini' : 'Sudah punya akun? Masuk di sini'}
            </button>
          </form>
        </div>

        {/* Footer info */}
        <div className="flex justify-center items-center gap-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          <span>Koneksi Aman SSL</span>
          <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>
          <button
            type="button"
            onClick={openReleaseNotes}
            title="Lihat catatan pembaruan versi"
            className="uppercase tracking-widest hover:text-red-600 transition-colors cursor-pointer"
          >
            Ali Motor v{APP_VERSION}
          </button>
        </div>
      </div>
    </div>
  );
}
