// Netlify Function: IGDB Batch Search
// Searches multiple games at once and returns best matches with covers

async function getAccessToken() {
  const response = await fetch(
    `https://id.twitch.tv/oauth2/token?client_id=${process.env.IGDB_CLIENT_ID}&client_secret=${process.env.IGDB_CLIENT_SECRET}&grant_type=client_credentials`,
    { method: 'POST' }
  );
  const data = await response.json();
  return data.access_token;
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { games } = JSON.parse(event.body);

    if (!games || !Array.isArray(games)) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing games array' }) };
    }

    const token = await getAccessToken();
    const results = {};

    // Process in chunks of 4 (IGDB rate limit: 4 req/sec)
    for (let i = 0; i < games.length; i++) {
      const gameName = games[i];

      try {
        const response = await fetch('https://api.igdb.com/v4/games', {
          method: 'POST',
          headers: {
            'Client-ID': process.env.IGDB_CLIENT_ID,
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
          },
          body: `search "${gameName}"; fields id,name,cover.image_id; limit 1;`,
        });

        const data = await response.json();

        if (data && data.length > 0 && data[0].cover) {
          results[gameName] = {
            igdbId: data[0].id,
            name: data[0].name,
            coverImageId: data[0].cover.image_id,
          };
        } else {
          results[gameName] = null;
        }
      } catch (err) {
        console.warn(`Failed to search for: ${gameName}`, err);
        results[gameName] = null;
      }

      // Rate limiting: wait 260ms between requests (slightly over 4/sec)
      if ((i + 1) % 4 === 0 && i < games.length - 1) {
        await delay(1100);
      } else {
        await delay(260);
      }
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(results),
    };
  } catch (err) {
    console.error('IGDB batch error:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'IGDB batch search failed' }),
    };
  }
}
