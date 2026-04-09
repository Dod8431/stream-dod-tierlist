// Tier definitions
export const TIERS = [
  {
    id: 'true-soty',
    label: 'THE TRUE SOTY',
    description: 'Le meilleur jeu — un seul choix possible',
    color: '#ff6b35',
    bgColor: 'rgba(255, 107, 53, 0.15)',
    borderColor: 'rgba(255, 107, 53, 0.4)',
    value: 6,
    exclusive: true,
  },
  {
    id: 'soty',
    label: 'SOTY',
    description: 'Stream of the Year',
    color: '#f0c040',
    bgColor: 'rgba(240, 192, 64, 0.15)',
    borderColor: 'rgba(240, 192, 64, 0.4)',
    value: 5,
  },
  {
    id: 'tres-bon',
    label: 'TRES BON STREAM',
    description: 'Équivalent A',
    color: '#22c55e',
    bgColor: 'rgba(34, 197, 94, 0.15)',
    borderColor: 'rgba(34, 197, 94, 0.4)',
    value: 4,
  },
  {
    id: 'ok',
    label: 'OK',
    description: 'Équivalent B',
    color: '#3b82f6',
    bgColor: 'rgba(59, 130, 246, 0.15)',
    borderColor: 'rgba(59, 130, 246, 0.4)',
    value: 3,
  },
  {
    id: 'on-ronfle',
    label: 'ON RONFLE',
    description: 'Équivalent C',
    color: '#a855f7',
    bgColor: 'rgba(168, 85, 247, 0.15)',
    borderColor: 'rgba(168, 85, 247, 0.4)',
    value: 2,
  },
  {
    id: 'arrete',
    label: 'TU RELANCES ÇA J\'ARRÊTE DISCORD NITRO',
    description: 'Le fond du fond',
    color: '#ef4444',
    bgColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: 'rgba(239, 68, 68, 0.4)',
    value: 1,
  },
];

export const TIER_MAP = Object.fromEntries(TIERS.map(t => [t.id, t]));

// Calculate community tier from votes
export function calculateCommunityTier(votes) {
  if (!votes || votes.length === 0) return null;

  // Count TRUE SOTY votes separately
  const trueSotyVotes = votes.filter(v => v.tierId === 'true-soty').length;

  // For the rest, calculate weighted average
  const nonTrueSotyVotes = votes.filter(v => v.tierId !== 'true-soty');

  // If all votes are true-soty, the community tier is true-soty
  if (nonTrueSotyVotes.length === 0 && trueSotyVotes > 0) {
    return { tierId: 'true-soty', score: 6, voteCount: trueSotyVotes };
  }

  // Combine: true-soty votes count as value 6
  const allValues = [
    ...Array(trueSotyVotes).fill(6),
    ...nonTrueSotyVotes.map(v => TIER_MAP[v.tierId]?.value || 3),
  ];

  const avg = allValues.reduce((a, b) => a + b, 0) / allValues.length;

  // Map average back to tier
  let resultTier;
  if (avg >= 5.5) resultTier = 'true-soty';
  else if (avg >= 4.5) resultTier = 'soty';
  else if (avg >= 3.5) resultTier = 'tres-bon';
  else if (avg >= 2.5) resultTier = 'ok';
  else if (avg >= 1.5) resultTier = 'on-ronfle';
  else resultTier = 'arrete';

  return { tierId: resultTier, score: avg, voteCount: allValues.length };
}

// For community TRUE SOTY: the game with the most "true-soty" individual votes
export function findCommunityTrueSoty(gamesWithVotes) {
  let maxVotes = 0;
  let trueSotyGame = null;

  for (const game of gamesWithVotes) {
    const trueSotyCount = (game.votes || []).filter(v => v.tierId === 'true-soty').length;
    if (trueSotyCount > maxVotes) {
      maxVotes = trueSotyCount;
      trueSotyGame = { ...game, trueSotyVotes: trueSotyCount };
    }
  }

  return trueSotyGame;
}

// Build IGDB cover URL from image_id
export function getIGDBCoverUrl(imageId, size = 'cover_big') {
  if (!imageId) return null;
  return `https://images.igdb.com/igdb/image/upload/t_${size}/${imageId}.jpg`;
}

// Admin password hash (simple, not security-critical)
export const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || 'admin123';
