import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Trophy, Menu, X, Shield, LogOut } from 'lucide-react';

export default function Header({ isAdmin, onLogout }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 bg-bg-primary/80 backdrop-blur-xl border-b border-white/5">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-lg bg-accent-gold/10 border border-accent-gold/20 flex items-center justify-center group-hover:bg-accent-gold/20 transition-colors">
            <Trophy size={18} className="text-accent-gold" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight">
            Stream<span className="text-accent-gold">TierList</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/" active={isActive('/')}>Accueil</NavLink>
          {isAdmin && (
            <NavLink to="/admin" active={location.pathname.startsWith('/admin')}>
              <Shield size={14} className="mr-1.5" />
              Admin
            </NavLink>
          )}
          {!isAdmin && (
            <NavLink to="/admin" active={false}>
              <Shield size={14} className="mr-1.5" />
              Admin
            </NavLink>
          )}
          {isAdmin && (
            <button
              onClick={onLogout}
              className="ml-2 flex items-center gap-1.5 px-3 py-1.5 text-sm text-red-400/70 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
            >
              <LogOut size={14} />
              Déconnexion
            </button>
          )}
        </nav>

        {/* Mobile toggle */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 text-white/60 hover:text-white"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/5 bg-bg-secondary px-4 py-3 space-y-1 fade-in">
          <MobileNavLink to="/" onClick={() => setMobileOpen(false)}>Accueil</MobileNavLink>
          <MobileNavLink to="/admin" onClick={() => setMobileOpen(false)}>Admin</MobileNavLink>
          {isAdmin && (
            <button
              onClick={() => { onLogout(); setMobileOpen(false); }}
              className="w-full text-left px-3 py-2 text-sm text-red-400/70 hover:text-red-400 rounded-lg"
            >
              Déconnexion
            </button>
          )}
        </div>
      )}
    </header>
  );
}

function NavLink({ to, active, children }) {
  return (
    <Link
      to={to}
      className={`flex items-center px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
        active
          ? 'text-accent-gold bg-accent-gold/10'
          : 'text-white/60 hover:text-white hover:bg-white/5'
      }`}
    >
      {children}
    </Link>
  );
}

function MobileNavLink({ to, onClick, children }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="block px-3 py-2 text-sm text-white/70 hover:text-white hover:bg-white/5 rounded-lg"
    >
      {children}
    </Link>
  );
}
