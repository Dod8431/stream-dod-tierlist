// IGDB search via Netlify Function (to keep API keys server-side)
export async function searchIGDB(gameName) {
  try {
    const response = await fetch('/.netlify/functions/igdb-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: gameName }),
    });

    if (!response.ok) {
      console.warn('IGDB search failed for:', gameName);
      return null;
    }

    const data = await response.json();
    return data; // Array of { id, name, cover: { image_id } }
  } catch (err) {
    console.error('IGDB search error:', err);
    return null;
  }
}

export async function searchIGDBBatch(gameNames) {
  try {
    const response = await fetch('/.netlify/functions/igdb-batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ games: gameNames }),
    });

    if (!response.ok) {
      console.warn('IGDB batch search failed');
      return {};
    }

    return await response.json(); // { gameName: { id, name, cover_image_id } }
  } catch (err) {
    console.error('IGDB batch error:', err);
    return {};
  }
}
