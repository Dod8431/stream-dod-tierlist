import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Send, User, AlertCircle, GripVertical, Star } from 'lucide-react';
import { getYear, getGames, hasUserVoted, submitVotes } from '../lib/db';
import { TIERS, getIGDBCoverUrl } from '../lib/tierlist';

export default function VotePage() {
  const { yearId } = useParams();
  const navigate = useNavigate();
  const [year, setYear] = useState(null);
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState('');
  const [usernameSet, setUsernameSet] = useState(false);
  const [alreadyVoted, setAlreadyVoted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(null);

  // Tier assignments: { gameId: tierId }
  const [assignments, setAssignments] = useState({});
  // Which game is selected as TRUE SOTY
  const [trueSoty, setTrueSoty] = useState(null);
  // Drag state
  const [draggedGame, setDraggedGame] = useState(null);

  useEffect(() => {
    loadData();
  }, [yearId]);

  async function loadData() {
    try {
      const [yearData, gamesData] = await Promise.all([
        getYear(yearId),
        getGames(yearId),
      ]);

      if (!yearData || yearData.archived) {
        setError('Cette tier list est archivée ou n\'existe pas.');
        setLoading(false);
        return;
      }

      setYear(yearData);
      setGames(gamesData);
    } catch (err) {
      setError('Impossible de charger les données.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSetUsername() {
    if (!username.trim()) return;
    const voted = await hasUserVoted(yearId, username.trim());
    if (voted) {
      setAlreadyVoted(true);
      return;
    }
    setUsernameSet(true);
  }

  function assignToTier(gameId, tierId) {
    if (tierId === 'true-soty') {
      // Exclusive: only one game
      setTrueSoty(gameId);
      setAssignments(prev => {
        const next = { ...prev };
        // Remove from any other tier
        delete next[gameId];
        return next;
      });
    } else {
      // If it was the true soty, unset it
      if (trueSoty === gameId) setTrueSoty(null);
      setAssignments(prev => ({ ...prev, [gameId]: tierId }));
    }
  }

  function removeFromTier(gameId) {
    if (trueSoty === gameId) setTrueSoty(null);
    setAssignments(prev => {
      const next = { ...prev };
      delete next[gameId];
      return next;
    });
  }

  function getGamesInTier(tierId) {
    if (tierId === 'true-soty') {
      return trueSoty ? [games.find(g => g.id === trueSoty)].filter(Boolean) : [];
    }
    return games.filter(g => assignments[g.id] === tierId);
  }

  function getUnassignedGames() {
    return games.filter(g => !assignments[g.id] && g.id !== trueSoty);
  }

  // Drag handlers
  function handleDragStart(e, game) {
    setDraggedGame(game);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', game.id);
  }

  function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }

  function handleDrop(e, tierId) {
    e.preventDefault();
    if (draggedGame) {
      assignToTier(draggedGame.id, tierId);
      setDraggedGame(null);
    }
  }

  function handleDropUnassigned(e) {
    e.preventDefault();
    if (draggedGame) {
      removeFromTier(draggedGame.id);
      setDraggedGame(null);
    }
  }

  async function handleSubmit() {
    const votes = [];

    if (trueSoty) {
      votes.push({ gameId: trueSoty, tierId: 'true-soty' });
    }

    for (const [gameId, tierId] of Object.entries(assignments)) {
      votes.push({ gameId, tierId });
    }

    if (votes.length === 0) {
      setError('Classe au moins un jeu avant de voter !');
      return;
    }

    setSubmitting(true);
    try {
      await submitVotes(yearId, username.trim(), votes);
      setSubmitted(true);
    } catch (err) {
      setError('Erreur lors de l\'envoi des votes.');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-8 h-8 border-2 border-accent-gold/30 border-t-accent-gold rounded-full animate-spin" />
      </div>
    );
  }

  if (error && !usernameSet) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 fade-in">
        <div className="card text-center py-12">
          <AlertCircle size={48} className="mx-auto text-red-400/50 mb-4" />
          <p className="text-white/60 mb-4">{error}</p>
          <Link to="/" className="btn-secondary inline-flex items-center gap-2">
            <ArrowLeft size={16} /> Retour
          </Link>
        </div>
      </div>
    );
  }

  // Success screen
  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 fade-in">
        <div className="card text-center py-16">
          <div className="w-20 h-20 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-6">
            <Send size={32} className="text-green-400" />
          </div>
          <h2 className="font-display font-bold text-2xl mb-2">Vote enregistré !</h2>
          <p className="text-white/50 mb-8">
            Merci <span className="text-accent-gold">{username}</span>, ton vote a été pris en compte.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link to={`/results/${yearId}`} className="btn-primary">
              Voir les résultats
            </Link>
            <Link to="/" className="btn-secondary">
              Retour à l'accueil
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Username prompt
  if (!usernameSet) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 fade-in">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-white/40 hover:text-white/60 mb-8 transition-colors">
          <ArrowLeft size={14} /> Retour
        </Link>
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-accent-purple/10 border border-accent-purple/20 flex items-center justify-center">
              <User size={18} className="text-accent-purple" />
            </div>
            <div>
              <h2 className="font-display font-semibold text-lg">Tier List {year?.year}</h2>
              <p className="text-sm text-white/40">Choisis un pseudo pour voter</p>
            </div>
          </div>

          <input
            type="text"
            value={username}
            onChange={e => { setUsername(e.target.value); setAlreadyVoted(false); }}
            onKeyDown={e => e.key === 'Enter' && handleSetUsername()}
            placeholder="Ton pseudo..."
            className="input-field mb-4"
            autoFocus
            maxLength={30}
          />

          {alreadyVoted && (
            <p className="text-red-400 text-sm mb-4 flex items-center gap-1.5">
              <AlertCircle size={14} />
              Ce pseudo a déjà voté pour cette année.
            </p>
          )}

          <button
            onClick={handleSetUsername}
            disabled={!username.trim()}
            className="btn-primary w-full disabled:opacity-40 disabled:cursor-not-allowed"
          >
            C'est parti !
          </button>
        </div>
      </div>
    );
  }

  // Main voting interface
  const unassigned = getUnassignedGames();

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 fade-in">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link to="/" className="p-2 text-white/40 hover:text-white/60 transition-colors">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="font-display font-bold text-xl">Tier List {year?.year}</h1>
            <p className="text-sm text-white/40">
              Votant : <span className="text-accent-gold">{username}</span>
              {' · '}
              {Object.keys(assignments).length + (trueSoty ? 1 : 0)} / {games.length} jeux classés
            </p>
          </div>
        </div>
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="btn-primary flex items-center gap-2"
        >
          <Send size={16} />
          {submitting ? 'Envoi...' : 'Valider mon vote'}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm flex items-center gap-2">
          <AlertCircle size={16} /> {error}
          <button onClick={() => setError(null)} className="ml-auto text-red-400/60 hover:text-red-400">✕</button>
        </div>
      )}

      {/* Tier rows */}
      <div className="card p-0 overflow-hidden mb-8">
        {TIERS.map(tier => {
          const tierGames = getGamesInTier(tier.id);
          return (
            <div
              key={tier.id}
              className="tier-row"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, tier.id)}
            >
              <div
                className="tier-label px-4 py-3 border-r border-white/5 shrink-0"
                style={{ backgroundColor: tier.bgColor, borderRightColor: tier.borderColor }}
              >
                <div className="text-center">
                  {tier.id === 'true-soty' && <Star size={16} className="mx-auto mb-1" style={{ color: tier.color }} />}
                  <span style={{ color: tier.color }} className="text-xs leading-tight block">
                    {tier.label}
                  </span>
                </div>
              </div>
              <div className="flex-1 flex flex-wrap items-center gap-2 p-3 min-h-[100px]">
                {tierGames.length === 0 && (
                  <span className="text-white/15 text-sm italic">
                    {tier.exclusive ? 'Glisse ton jeu favori ici (un seul)' : 'Glisse des jeux ici...'}
                  </span>
                )}
                {tierGames.map(game => (
                  <GameCard
                    key={game.id}
                    game={game}
                    onDragStart={handleDragStart}
                    onRemove={() => removeFromTier(game.id)}
                    inTier
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Unassigned games pool */}
      <div className="card" onDragOver={handleDragOver} onDrop={handleDropUnassigned}>
        <h3 className="font-display font-semibold text-sm text-white/50 uppercase tracking-wider mb-4">
          Jeux à classer ({unassigned.length} restants)
          <span className="text-white/25 font-normal normal-case tracking-normal ml-2">
            — Glisse-les dans un tier ou clique dessus
          </span>
        </h3>
        <div className="flex flex-wrap gap-2">
          {unassigned.map(game => (
            <GameCardWithMenu
              key={game.id}
              game={game}
              onDragStart={handleDragStart}
              onAssign={(tierId) => assignToTier(game.id, tierId)}
            />
          ))}
          {unassigned.length === 0 && (
            <p className="text-white/20 text-sm py-4">
              Tous les jeux sont classés ! Tu peux valider ton vote.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function GameCard({ game, onDragStart, onRemove, inTier }) {
  const coverUrl = game.igdbImageId
    ? getIGDBCoverUrl(game.igdbImageId)
    : game.coverUrl || null;

  return (
    <div
      className="game-card"
      draggable
      onDragStart={(e) => onDragStart(e, game)}
    >
      {coverUrl ? (
        <img src={coverUrl} alt={game.name} loading="lazy" />
      ) : (
        <div className="w-full h-full bg-bg-tertiary flex items-center justify-center p-2">
          <span className="text-[10px] text-white/40 text-center leading-tight">{game.name}</span>
        </div>
      )}
      <div className="overlay">
        <span className="text-white">{game.name}</span>
      </div>
      {inTier && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="absolute top-1 right-1 w-5 h-5 bg-black/70 rounded-full flex items-center justify-center text-white/60 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity text-xs"
        >
          ✕
        </button>
      )}
    </div>
  );
}

function GameCardWithMenu({ game, onDragStart, onAssign }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const coverUrl = game.igdbImageId
    ? getIGDBCoverUrl(game.igdbImageId)
    : game.coverUrl || null;

  return (
    <div className="relative">
      <div
        className="game-card"
        draggable
        onDragStart={(e) => onDragStart(e, game)}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {coverUrl ? (
          <img src={coverUrl} alt={game.name} loading="lazy" />
        ) : (
          <div className="w-full h-full bg-bg-tertiary flex items-center justify-center p-2">
            <span className="text-[10px] text-white/40 text-center leading-tight">{game.name}</span>
          </div>
        )}
        <div className="overlay">
          <span className="text-white">{game.name}</span>
        </div>
      </div>

      {menuOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-1 z-50 bg-bg-secondary border border-white/10 rounded-lg shadow-2xl overflow-hidden min-w-[200px] fade-in">
            {TIERS.map(tier => (
              <button
                key={tier.id}
                onClick={() => { onAssign(tier.id); setMenuOpen(false); }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-white/5 transition-colors flex items-center gap-2"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: tier.color }}
                />
                <span className="text-white/80 truncate">{tier.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
