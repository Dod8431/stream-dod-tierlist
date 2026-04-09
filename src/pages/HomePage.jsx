import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Vote, BarChart3, Archive, ChevronRight } from 'lucide-react';
import { getYears } from '../lib/db';

export default function HomePage() {
  const [years, setYears] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadYears();
  }, []);

  async function loadYears() {
    try {
      const data = await getYears();
      setYears(data);
    } catch (err) {
      console.error('Failed to load years:', err);
    } finally {
      setLoading(false);
    }
  }

  const activeYears = years.filter(y => !y.archived);
  const archivedYears = years.filter(y => y.archived);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-8 h-8 border-2 border-accent-gold/30 border-t-accent-gold rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 fade-in">
      {/* Hero */}
      <div className="text-center mb-16">
        <h1 className="font-display font-bold text-4xl md:text-5xl tracking-tight mb-4">
          La Tier List des <span className="text-accent-gold">Streams</span>
        </h1>
        <p className="text-white/50 text-lg max-w-xl mx-auto">
          Classe les jeux streamés cette année et compare tes goûts avec la communauté.
        </p>
      </div>

      {/* Active years */}
      {activeYears.length > 0 && (
        <section className="mb-12">
          <h2 className="font-display font-semibold text-xl mb-6 flex items-center gap-2">
            <Vote size={20} className="text-accent-gold" />
            Votes ouverts
          </h2>
          <div className="grid gap-4 stagger">
            {activeYears.map(year => (
              <YearCard key={year.id} year={year} active />
            ))}
          </div>
        </section>
      )}

      {/* Archived years */}
      {archivedYears.length > 0 && (
        <section>
          <h2 className="font-display font-semibold text-xl mb-6 flex items-center gap-2">
            <Archive size={20} className="text-white/40" />
            Archives
          </h2>
          <div className="grid gap-4 stagger">
            {archivedYears.map(year => (
              <YearCard key={year.id} year={year} />
            ))}
          </div>
        </section>
      )}

      {/* Empty state */}
      {years.length === 0 && (
        <div className="card text-center py-16">
          <Calendar size={48} className="mx-auto text-white/20 mb-4" />
          <p className="text-white/40 text-lg mb-2">Aucune tier list pour le moment</p>
          <p className="text-white/25 text-sm">L'admin doit créer une année pour commencer.</p>
        </div>
      )}
    </div>
  );
}

function YearCard({ year, active }) {
  return (
    <div className="card hover:border-white/10 transition-all group">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-xl flex items-center justify-center font-display font-bold text-xl ${
            active
              ? 'bg-accent-gold/10 text-accent-gold border border-accent-gold/20'
              : 'bg-white/5 text-white/40 border border-white/10'
          }`}>
            {year.year}
          </div>
          <div>
            <h3 className="font-display font-semibold text-lg">
              Tier List {year.year}
            </h3>
            <p className="text-sm text-white/40">
              {active ? (
                <span className="text-green-400/80">Votes ouverts</span>
              ) : (
                <span className="text-white/30">Archivée</span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {active && (
            <Link
              to={`/vote/${year.id}`}
              className="btn-primary text-sm flex items-center gap-1.5"
            >
              <Vote size={14} />
              Voter
            </Link>
          )}
          <Link
            to={`/results/${year.id}`}
            className="btn-secondary text-sm flex items-center gap-1.5"
          >
            <BarChart3 size={14} />
            Résultats
            <ChevronRight size={14} className="opacity-50 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  );
}
