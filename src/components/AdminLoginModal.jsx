import React, { useState, useRef } from 'react';
import useModalA11y from '../hooks/useModalA11y';
import { Lock, KeyRound, Mail, X, AlertCircle } from 'lucide-react';
import { BUSINESS_CONFIG, adminSignIn, adminSignInGoogle } from '../services/api';

export default function AdminLoginModal({ isOpen, onClose, onLoginSuccess }) {
  const dialogRef = useRef(null);
  useModalA11y(isOpen, onClose, dialogRef);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await adminSignIn(email.trim(), password);
      setPassword('');
      onLoginSuccess();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="login-title" tabIndex={-1} className="bg-white w-full max-w-sm rounded-3xl shadow-2xl border border-stone-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-stone-900 px-6 py-5 text-white flex justify-between items-center">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-full bg-rose-500/20 border border-rose-400/40 flex items-center justify-center">
              <Lock className="w-4 h-4 text-rose-300" />
            </div>
            <div>
              <h3 id="login-title" className="font-serif font-bold text-sm tracking-wide">Acceso Administrativo</h3>
              <p className="text-xs text-stone-400">{BUSINESS_CONFIG.brandName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-stone-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Formulario de acceso */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-stone-600 text-center">
            Ingresa con tu correo y contraseña para gestionar citas y catálogo.
          </p>
          <div className="relative">
            <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
            <input type="email" required autoFocus autoComplete="username" placeholder="Correo"
              value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900" />
          </div>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
            <input type="password" required autoComplete="current-password" placeholder="Contraseña"
              value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900" />
          </div>
          {error && (
            <div className="flex items-center space-x-1.5 text-xs text-red-600 justify-center">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{error}</span>
            </div>
          )}
          <button type="button" onClick={() => adminSignInGoogle().catch(err => setError(err.message))}
            className="w-full py-2.5 bg-white hover:bg-stone-50 border border-stone-300 text-stone-800 font-semibold text-xs rounded-xl transition-all">
            Continuar con Google
          </button>
          <div className="text-center text-xs text-stone-400">o con correo y contraseña</div>
          <button type="submit" disabled={loading}
            className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white font-semibold text-xs rounded-xl shadow-md transition-all uppercase tracking-wider">
            {loading ? 'Ingresando...' : 'Ingresar al Panel'}
          </button>
        </form>

      </div>
    </div>
  );
}
