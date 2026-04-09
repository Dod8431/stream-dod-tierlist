import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import HomePage from './pages/HomePage';
import VotePage from './pages/VotePage';
import ResultsPage from './pages/ResultsPage';
import AdminPage from './pages/AdminPage';
import AdminLogin from './pages/AdminLogin';

export default function App() {
  const [isAdmin, setIsAdmin] = useState(() => {
    return sessionStorage.getItem('stl-admin') === 'true';
  });

  const loginAdmin = () => {
    sessionStorage.setItem('stl-admin', 'true');
    setIsAdmin(true);
  };

  const logoutAdmin = () => {
    sessionStorage.removeItem('stl-admin');
    setIsAdmin(false);
  };

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Header isAdmin={isAdmin} onLogout={logoutAdmin} />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/vote/:yearId" element={<VotePage />} />
            <Route path="/results/:yearId" element={<ResultsPage />} />
            <Route
              path="/admin"
              element={
                isAdmin ? <AdminPage /> : <AdminLogin onLogin={loginAdmin} />
              }
            />
            <Route
              path="/admin/:yearId"
              element={
                isAdmin ? <AdminPage /> : <AdminLogin onLogin={loginAdmin} />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="py-6 text-center text-white/20 text-sm font-body border-t border-white/5">
          Stream Tier List — Entre amis
        </footer>
      </div>
    </BrowserRouter>
  );
}
