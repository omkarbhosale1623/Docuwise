import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

export default function AuthModal({ isOpen, onClose, initialMode = 'login' }) {
  const [mode, setMode]             = useState(initialMode);
  const [firstName, setFirstName]   = useState('');
  const [lastName, setLastName]     = useState('');
  const [email, setEmail]           = useState('');
  const [password, setPassword]     = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => { setMode(initialMode); }, [initialMode]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const normalizedEmail = email.trim();
    const normalizedFirstName = firstName.trim();
    const normalizedLastName = lastName.trim();

    let result;
    if (mode === 'login') {
      result = await login(normalizedEmail, password);
    } else {
      result = await register(normalizedFirstName, normalizedLastName, normalizedEmail, password);
    }

    setSubmitting(false);

    if (result.success) {
      toast.success(mode === 'login' ? 'Welcome back! 👋' : 'Account created! 🎉');
      onClose();
      navigate('/dashboard');
    } else {
      toast.error(result.message);
    }
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50"
         onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl p-9 w-[440px] max-w-[95vw] relative fade-up shadow-xl">
        <button onClick={onClose}
          className="absolute top-4 right-4 w-7 h-7 rounded-full bg-surface2 flex items-center
                     justify-center text-muted hover:bg-surface3 border-none cursor-pointer">
          <X size={14} />
        </button>

        <h2 className="font-serif text-[26px] mb-1">
          {mode === 'login' ? 'Welcome back' : 'Create account'}
        </h2>
        <p className="text-sm text-muted mb-7">
          {mode === 'login' ? 'Sign in to your DocuWise account' : 'Start for free — no credit card needed'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[13px] font-medium block mb-1.5">First name</label>
                <input className="input" type="text" required placeholder="Alex"
                       value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              </div>
              <div>
                <label className="text-[13px] font-medium block mb-1.5">Last name</label>
                <input className="input" type="text" required placeholder="Johnson"
                       value={lastName} onChange={(e) => setLastName(e.target.value)} />
              </div>
            </div>
          )}

          <div>
            <label className="text-[13px] font-medium block mb-1.5">Email</label>
            <input className="input" type="email" required placeholder="you@example.com"
                   value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>

          <div>
            <label className="text-[13px] font-medium block mb-1.5">Password</label>
            <input className="input" type="password" required placeholder="••••••••" minLength={6}
                   value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          <button type="submit" disabled={submitting}
            className="btn-primary w-full justify-center py-3 text-[14px] mt-2 disabled:opacity-60">
            {submitting
              ? (mode === 'login' ? 'Signing in…' : 'Creating account…')
              : (mode === 'login' ? 'Sign in' : 'Create account')}
          </button>
        </form>

        <p className="text-center text-[13px] text-muted mt-5">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
            className="text-accent font-medium bg-transparent border-none cursor-pointer hover:underline">
            {mode === 'login' ? 'Create one free' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
}
