import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Users, Trophy, Star, ChevronDown, ChevronUp, Crown } from 'lucide-react';
import { getYear, getAllVotesForYear, getVotersForYear } from '../lib/db';
import { TIERS, TIER_MAP, calculateCommunityTier, findCommunityTrueSoty, getIGDBCoverUrl } from '../lib/tierlist';

export default function ResultsPage() {
  const { yearId } = useParams();
  const [year, setYear] = useState(null);
  const [gamesWithVotes, setGamesWithVotes] = useState([]);
  const [voters, setVoters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showVoters, setShowVoters] = useState(false);
  const [selectedGame, setSelectedGame] = useState(null);

  useEffect(() => {
    loadData();
  }, [yearId]);

  async function loadData() {
    try {
      const [yearData, gamesData, votersData] = await Promise.all([
        getYear(yearId),
        getAllVotesForYear(yearId),
        getVotersForYear(yearId),
      ]);
      setYear(yearData);
      setGamesWithVotes(gamesData);
      setVoters(votersData);
    } catch (err) {
      console.error('Failed to load results:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-8 h-8 border-2 border-accent-gold/30 border-t-accent-gold rounded-full animate-spin" />
      </div>
    );
  }

  // Calculate community tiers
  const communityTrueSoty = findCommunityTrueSoty(gamesWithVotes);
  const gamesWithCommunityTier = gamesWithVotes
    .map(game => {
      const ct = calculateCommunityTier(game.votes);
      return { ...game, communityTier: ct };
    })
    .filter(g => g.communityTier);

  // Group by community tier
  const tierGroups = {};
  for (const tier of TIERS) {
    tierGroups[tier.id] = [];
  }

  // Handle TRUE SOTY separately
  if (communityTrueSoty && communityTrueSoty.trueSotyVotes > 0) {
    tierGroups['true-soty'] = [communityTrueSoty];
  }

  // Assign the rest to their community tier, excluding the TRUE SOTY from other tiers
  for (const game of gamesWithCommunityTier) {
    if (communityTrueSoty && game.id === communityTrueSoty.id && communityTrueSoty.trueSotyVotes > 0) {
      continue; // Already in true-soty
    }
    const tierId = game.communityTier.tierId;
    // Don't put anything else in true-soty (it's exclusive to the most voted)
    if (tierId === 'true-soty') {
      tierGroups['soty'].push(game);
    } else {
      tierGroups[tierId].push(game);
    }
  }

  // Sort each tier by score descending
  for (const tierId of Object.keys(tierGroups)) {
    tierGroups[tierId].sort((a, b) => {
      const scoreA = a.communityTier?.score || a.trueSotyVotes || 0;
      const scoreB = b.communityTier?.score || b.trueSotyVotes || 0;
      return scoreB - scoreA;
    });
  }

  const totalVoters = voters.length;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 fade-in">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link to="/" className="p-2 text-white/40 hover:text-white/60 transition-colors">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="font-display font-bold text-xl">
              Résultats {year?.year}
              {year?.archived && (
                <span className="ml-2 badge bg-white/5 text-white/30 border border-white/10 text-xs">
                  Archivée
                </span>
              )}
            </h1>
            <p className="text-sm text-white/40">
              {totalVoters} votant{totalVoters !== 1 ? 's' : ''} · {gamesWithVotes.length} jeux
            </p>
          </div>
        </div>

        {!year?.archived && (
          <Link to={`/vote/${yearId}`} className="btn-primary text-sm">
            Voter
          </Link>
        )}
      </div>

      {/* No votes yet */}
      {totalVoters === 0 && (
        <div className="card text-center py-16 mb-8">
          <Users size={48} className="mx-auto text-white/15 mb-4" />
          <p className="text-white/40 text-lg">Aucun vote pour le moment</p>
          {!year?.archived && (
            <Link to={`/vote/${yearId}`} className="btn-primary mt-4 inline-block">
              Sois le premier à voter !
            </Link>
          )}
        </div>
      )}

      {/* Community Tier List */}
      {totalVoters > 0 && (
        <div className="card p-0 overflow-hidden mb-8">
          {TIERS.map(tier => {
            const tierGames = tierGroups[tier.id];
            if (tierGames.length === 0) return null;

            return (
              <div key={tier.id} className="tier-row">
                <div
                  className="tier-label px-4 py-3 border-r border-white/5 shrink-0"
                  style={{ backgroundColor: tier.bgColor, borderRightColor: tier.borderColor }}
                >
                  <div className="text-center">
                    {tier.id === 'true-soty' && <Crown size={16} className="mx-auto mb-1" style={{ color: tier.color }} />}
                    <span style={{ color: tier.color }} className="text-xs leading-tight block">
                      {tier.label}
                    </span>
                  </div>
                </div>
                <div className="flex-1 flex flex-wrap items-center gap-2 p-3">
                  {tierGames.map(game => (
                    <ResultGameCard
                      key={game.id}
                      game={game}
                      tier={tier}
                      onClick={() => setSelectedGame(selectedGame?.id === game.id ? null : game)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Game detail panel */}
      {selectedGame && (
        <GameDetailPanel
          game={selectedGame}
          onClose={() => setSelectedGame(null)}
        />
      )}

      {/* Voters list */}
      {totalVoters > 0 && (
        <div className="card">
          <button
            onClick={() => setShowVoters(!showVoters)}
            className="w-full flex items-center justify-between text-left"
          >
            <h3 className="font-display font-semibold flex items-center gap-2">
              <Users size={18} className="text-accent-purple" />
              Votants ({totalVoters})
            </h3>
            {showVoters ? <ChevronUp size={18} className="text-white/40" /> : <ChevronDown size={18} className="text-white/40" />}
          </button>

          {showVoters && (
            <div className="mt-4 space-y-3 stagger">
              {voters.map(voter => (
                <VoterRow key={voter.username} voter={voter} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ResultGameCard({ game, tier, onClick }) {
  const coverUrl = game.igdbImageId
    ? getIGDBCoverUrl(game.igdbImageId)
    : game.coverUrl || null;

  const voteCount = game.votes?.length || game.trueSotyVotes || 0;

  return (
    <div
      className="game-card cursor-pointer"
      onClick={onClick}
    >
      {coverUrl ? (
        <img src={coverUrl} alt={game.name} loading="lazy" />
      ) : (
        <div className="w-full h-full bg-bg-tertiary flex items-center justify-center p-2">
          <span className="text-[10px] text-white/40 text-center leading-tight">{game.name}</span>
        </div>
      )}
      <div className="overlay">
        <div>
          <span className="text-white block">{game.name}</span>
          <span className="text-white/50 text-[9px]">{voteCount} vote{voteCount !== 1 ? 's' : ''}</span>
        </div>
      </div>
      {/* Vote count badge */}
      <div className="absolute top-1 right-1 bg-black/70 text-white/80 text-[9px] px-1.5 py-0.5 rounded-full font-mono">
        {voteCount}
      </div>
    </div>
  );
}

function GameDetailPanel({ game, onClose }) {
  const coverUrl = game.igdbImageId
    ? getIGDBCoverUrl(game.igdbImageId, 'cover_big')
    : game.coverUrl || null;

  const votes = game.votes || [];

  // Count votes per tier
  const tierCounts = {};
  for (const tier of TIERS) {
    tierCounts[tier.id] = votes.filter(v => v.tierId === tier.id).length;
  }

  return (
    <div className="card mb-8 fade-in">
      <div className="flex items-start gap-4">
        {coverUrl && (
          <img src={coverUrl} alt={game.name} className="w-20 h-28 object-cover rounded-lg shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display font-bold text-lg">{game.name}</h3>
            <button onClick={onClose} className="text-white/30 hover:text-white/60 text-sm shrink-0">✕</button>
          </div>
          <p className="text-sm text-white/40 mb-3">{votes.length} vote{votes.length !== 1 ? 's' : ''}</p>

          {/* Tier distribution */}
          <div className="space-y-1.5 mb-4">
            {TIERS.map(tier => {
              const count = tierCounts[tier.id];
              if (count === 0) return null;
              const pct = Math.round((count / votes.length) * 100);
              return (
                <div key={tier.id} className="flex items-center gap-2 text-xs">
                  <span className="w-[160px] truncate text-right" style={{ color: tier.color }}>{tier.label}</span>
                  <div className="flex-1 h-4 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: tier.color + '66' }}
                    />
                  </div>
                  <span className="text-white/40 w-12 text-right font-mono">{pct}%</span>
                </div>
              );
            })}
          </div>

          {/* Individual votes */}
          <div className="flex flex-wrap gap-1.5">
            {votes.map((vote, i) => {
              const tier = TIER_MAP[vote.tierId];
              return (
                <span
                  key={i}
                  className="text-[11px] px-2 py-0.5 rounded-full border"
                  style={{
                    color: tier?.color || '#fff',
                    borderColor: (tier?.color || '#fff') + '33',
                    backgroundColor: (tier?.color || '#fff') + '10',
                  }}
                >
                  {vote.displayName}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function VoterRow({ voter }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-bg-tertiary/50 rounded-lg p-3">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-accent-purple/10 border border-accent-purple/20 flex items-center justify-center text-xs font-display font-bold text-accent-purple">
            {voter.displayName.charAt(0).toUpperCase()}
          </div>
          <span className="font-medium text-sm">{voter.displayName}</span>
          <span className="text-white/30 text-xs">{voter.voteCount} jeux classés</span>
        </div>
        {expanded ? <ChevronUp size={14} className="text-white/30" /> : <ChevronDown size={14} className="text-white/30" />}
      </button>

      {expanded && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {voter.votes.map((vote, i) => {
            const tier = TIER_MAP[vote.tierId];
            return (
              <span
                key={i}
                className="text-[11px] px-2 py-1 rounded-md border bg-bg-primary/50"
                style={{
                  borderColor: (tier?.color || '#fff') + '33',
                }}
              >
                <span className="text-white/70">{vote.gameName}</span>
                <span className="ml-1.5" style={{ color: tier?.color }}>{tier?.label || vote.tierId}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
