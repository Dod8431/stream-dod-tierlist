import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';

// ─── YEARS ───────────────────────────────────────────────
export async function getYears() {
  const snap = await getDocs(query(collection(db, 'years'), orderBy('year', 'desc')));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getYear(yearId) {
  const snap = await getDoc(doc(db, 'years', yearId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function createYear(year) {
  const yearId = `year-${year}`;
  await setDoc(doc(db, 'years', yearId), {
    year: Number(year),
    archived: false,
    createdAt: serverTimestamp(),
  });
  return yearId;
}

export async function archiveYear(yearId) {
  await updateDoc(doc(db, 'years', yearId), { archived: true, archivedAt: serverTimestamp() });
}

export async function unarchiveYear(yearId) {
  await updateDoc(doc(db, 'years', yearId), { archived: false, archivedAt: null });
}

export async function deleteYear(yearId) {
  // Delete all games for this year
  const games = await getGames(yearId);
  const batch = writeBatch(db);
  for (const game of games) {
    // Delete votes for each game
    const votes = await getDocs(collection(db, 'years', yearId, 'games', game.id, 'votes'));
    votes.docs.forEach(v => batch.delete(v.ref));
    batch.delete(doc(db, 'years', yearId, 'games', game.id));
  }
  batch.delete(doc(db, 'years', yearId));
  await batch.commit();
}

// ─── GAMES ───────────────────────────────────────────────
export async function getGames(yearId) {
  const snap = await getDocs(
    query(collection(db, 'years', yearId, 'games'), orderBy('name', 'asc'))
  );
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function addGame(yearId, gameData) {
  const ref = await addDoc(collection(db, 'years', yearId, 'games'), {
    ...gameData,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateGame(yearId, gameId, gameData) {
  await updateDoc(doc(db, 'years', yearId, 'games', gameId), gameData);
}

export async function deleteGame(yearId, gameId) {
  // Delete votes first
  const votes = await getDocs(collection(db, 'years', yearId, 'games', gameId, 'votes'));
  const batch = writeBatch(db);
  votes.docs.forEach(v => batch.delete(v.ref));
  batch.delete(doc(db, 'years', yearId, 'games', gameId));
  await batch.commit();
}

export async function importGames(yearId, games) {
  const batch = writeBatch(db);
  for (const game of games) {
    const ref = doc(collection(db, 'years', yearId, 'games'));
    batch.set(ref, {
      name: game.name,
      igdbImageId: game.igdbImageId || null,
      coverUrl: game.coverUrl || null,
      igdbId: game.igdbId || null,
      createdAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

// ─── VOTES ───────────────────────────────────────────────
export async function getVotesForGame(yearId, gameId) {
  const snap = await getDocs(collection(db, 'years', yearId, 'games', gameId, 'votes'));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getAllVotesForYear(yearId) {
  const games = await getGames(yearId);
  const result = [];
  for (const game of games) {
    const votes = await getVotesForGame(yearId, game.id);
    result.push({ ...game, votes });
  }
  return result;
}

export async function hasUserVoted(yearId, username) {
  // Check if user has any vote in this year
  const games = await getGames(yearId);
  for (const game of games) {
    const snap = await getDocs(
      query(
        collection(db, 'years', yearId, 'games', game.id, 'votes'),
        where('username', '==', username.toLowerCase())
      )
    );
    if (!snap.empty) return true;
  }
  return false;
}

export async function submitVotes(yearId, username, votes) {
  // votes is an array of { gameId, tierId }
  const batch = writeBatch(db);
  for (const vote of votes) {
    const ref = doc(collection(db, 'years', yearId, 'games', vote.gameId, 'votes'));
    batch.set(ref, {
      username: username.toLowerCase(),
      displayName: username,
      tierId: vote.tierId,
      votedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export async function deleteVotesByUser(yearId, username) {
  const games = await getGames(yearId);
  const batch = writeBatch(db);
  let count = 0;
  for (const game of games) {
    const snap = await getDocs(
      query(
        collection(db, 'years', yearId, 'games', game.id, 'votes'),
        where('username', '==', username.toLowerCase())
      )
    );
    snap.docs.forEach(v => {
      batch.delete(v.ref);
      count++;
    });
  }
  if (count > 0) await batch.commit();
  return count;
}

// Get list of all voters for a year
export async function getVotersForYear(yearId) {
  const gamesWithVotes = await getAllVotesForYear(yearId);
  const voterMap = {};

  for (const game of gamesWithVotes) {
    for (const vote of game.votes) {
      if (!voterMap[vote.username]) {
        voterMap[vote.username] = {
          username: vote.username,
          displayName: vote.displayName,
          voteCount: 0,
          votes: [],
        };
      }
      voterMap[vote.username].voteCount++;
      voterMap[vote.username].votes.push({
        gameId: game.id,
        gameName: game.name,
        tierId: vote.tierId,
      });
    }
  }

  return Object.values(voterMap).sort((a, b) => b.voteCount - a.voteCount);
}
