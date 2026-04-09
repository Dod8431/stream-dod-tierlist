import React, { useState } from 'react';
import { Shield, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ADMIN_PASSWORD } from '../lib/tierlist';

export default function AdminLogin({ onLogin }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      onLogin();
    } else {
      setError(true);
      setPassword('');
    }
  }

  return (
    <div className="max-w-sm mx-auto px-4 py-16 fade-in">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-white/40 hover:text-white/60 mb-8 transition-colors">
        <ArrowLeft size={14} /> Retour
      </Link>

      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-accent-gold/10 border border-accent-gold/20 flex items-center justify-center">
            <Shield size={18} className="text-accent-gold" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-lg">Admin</h2>
            <p className="text-sm text-white/40">Accès restreint</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <input
            type="password"
            value={password}
            onChange={e => { setPassword(e.target.value); setError(false); }}
            placeholder="Mot de passe..."
            className="input-field mb-4"
            autoFocus
          />

          {error && (
            <p className="text-red-400 text-sm mb-4">Mot de passe incorrect.</p>
          )}

          <button type="submit" className="btn-primary w-full">
            Se connecter
          </button>
        </form>
      </div>
    </div>
  );
}
