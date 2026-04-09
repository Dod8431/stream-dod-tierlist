// Netlify Function: IGDB Search
// Proxies IGDB API calls to keep Client ID / Secret server-side

async function getAccessToken() {
  const response = await fetch(
    `https://id.twitch.tv/oauth2/token?client_id=${process.env.IGDB_CLIENT_ID}&client_secret=${process.env.IGDB_CLIENT_SECRET}&grant_type=client_credentials`,
    { method: 'POST' }
  );
  const data = await response.json();
  return data.access_token;
}

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { query: gameName } = JSON.parse(event.body);

    if (!gameName) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing query' }) };
    }

    const token = await getAccessToken();

    const response = await fetch('https://api.igdb.com/v4/games', {
      method: 'POST',
      headers: {
        'Client-ID': process.env.IGDB_CLIENT_ID,
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
      body: `search "${gameName}"; fields id,name,cover.image_id; limit 5;`,
    });

    const data = await response.json();

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    };
  } catch (err) {
    console.error('IGDB search error:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'IGDB search failed' }),
    };
  }
}
