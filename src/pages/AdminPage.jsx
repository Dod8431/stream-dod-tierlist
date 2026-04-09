import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Plus, Trash2, Archive, ArchiveRestore, Upload, Search, Save,
  ChevronRight, Edit3, Users, Gamepad2, AlertCircle, Check,
  X, RefreshCw, Image, Loader2
} from 'lucide-react';
import {
  getYears, getYear, createYear, archiveYear, unarchiveYear, deleteYear,
  getGames, addGame, updateGame, deleteGame, importGames,
  getVotersForYear, deleteVotesByUser,
} from '../lib/db';
import { searchIGDB, searchIGDBBatch } from '../lib/igdb';
import { getIGDBCoverUrl } from '../lib/tierlist';
import Papa from 'papaparse';

export default function AdminPage() {
  const { yearId } = useParams();
  const navigate = useNavigate();

  if (yearId) {
    return <AdminYearDetail yearId={yearId} />;
  }

  return <AdminDashboard />;
}

// ─── DASHBOARD ───────────────────────────────────────────
function AdminDashboard() {
  const navigate = useNavigate();
  const [years, setYears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newYear, setNewYear] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => { loadYears(); }, []);

  async function loadYears() {
    setLoading(true);
    const data = await getYears();
    setYears(data);
    setLoading(false);
  }

  async function handleCreateYear() {
    if (!newYear || isNaN(newYear)) return;
    if (years.some(y => y.year === Number(newYear))) {
      alert('Cette année existe déjà.');
      return;
    }
    setCreating(true);
    const id = await createYear(newYear);
    setNewYear('');
    await loadYears();
    setCreating(false);
    navigate(`/admin/${id}`);
  }

  async function handleArchive(yearId, archived) {
    if (archived) {
      await unarchiveYear(yearId);
    } else {
      if (!confirm('Archiver cette année ? Les votes seront fermés.')) return;
      await archiveYear(yearId);
    }
    await loadYears();
  }

  async function handleDelete(yearId) {
    if (!confirm('Supprimer cette année et tous ses jeux/votes ? Cette action est irréversible.')) return;
    await deleteYear(yearId);
    await loadYears();
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-8 h-8 border-2 border-accent-gold/30 border-t-accent-gold rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 fade-in">
      <h1 className="font-display font-bold text-2xl mb-8">Panel Admin</h1>

      {/* Create year */}
      <div className="card mb-8">
        <h2 className="font-display font-semibold mb-4">Créer une année</h2>
        <div className="flex gap-3">
          <input
            type="number"
            value={newYear}
            onChange={e => setNewYear(e.target.value)}
            placeholder="2025"
            className="input-field max-w-[120px]"
            min="2020"
            max="2099"
          />
          <button
            onClick={handleCreateYear}
            disabled={creating || !newYear}
            className="btn-primary flex items-center gap-2 disabled:opacity-40"
          >
            <Plus size={16} /> Créer
          </button>
        </div>
      </div>

      {/* Years list */}
      <div className="space-y-3">
        {years.map(year => (
          <div key={year.id} className="card flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center font-display font-bold ${
                year.archived
                  ? 'bg-white/5 text-white/30 border border-white/10'
                  : 'bg-accent-gold/10 text-accent-gold border border-accent-gold/20'
              }`}>
                {year.year}
              </div>
              <div>
                <span className="font-display font-semibold">Tier List {year.year}</span>
                <span className={`ml-2 text-xs ${year.archived ? 'text-white/30' : 'text-green-400/70'}`}>
                  {year.archived ? 'Archivée' : 'Active'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to={`/admin/${year.id}`}
                className="btn-secondary text-sm flex items-center gap-1.5"
              >
                <Edit3 size={14} /> Gérer
                <ChevronRight size={14} className="opacity-40" />
              </Link>
              <button
                onClick={() => handleArchive(year.id, year.archived)}
                className="btn-secondary text-sm flex items-center gap-1.5"
                title={year.archived ? 'Réouvrir' : 'Archiver'}
              >
                {year.archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
              </button>
              <button
                onClick={() => handleDelete(year.id)}
                className="btn-danger text-sm flex items-center gap-1.5"
                title="Supprimer"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}

        {years.length === 0 && (
          <div className="card text-center py-12 text-white/30">
            Aucune année créée. Commence par en créer une !
          </div>
        )}
      </div>
    </div>
  );
}

// ─── YEAR DETAIL ─────────────────────────────────────────
function AdminYearDetail({ yearId }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState('games');
  const [games, setGames] = useState([]);
  const [voters, setVoters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(null);

  useEffect(() => { loadAll(); }, [yearId]);

  async function loadAll() {
    setLoading(true);
    try {
      const [y, g, v] = await Promise.all([
        getYear(yearId),
        getGames(yearId),
        getVotersForYear(yearId),
      ]);
      setYear(y);
      setGames(g);
      setVoters(v);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-8 h-8 border-2 border-accent-gold/30 border-t-accent-gold rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 fade-in">
      <div className="flex items-center gap-3 mb-8">
        <Link to="/admin" className="p-2 text-white/40 hover:text-white/60 transition-colors">
          <ChevronRight size={18} className="rotate-180" />
        </Link>
        <div>
          <h1 className="font-display font-bold text-2xl">
            Tier List {year?.year}
            {year?.archived && <span className="ml-2 badge bg-white/5 text-white/30 border border-white/10 text-xs">Archivée</span>}
          </h1>
          <p className="text-sm text-white/40">{games.length} jeux · {voters.length} votants</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-white/5 pb-px">
        <TabButton active={tab === 'games'} onClick={() => setTab('games')}>
          <Gamepad2 size={14} /> Jeux ({games.length})
        </TabButton>
        <TabButton active={tab === 'import'} onClick={() => setTab('import')}>
          <Upload size={14} /> Import CSV
        </TabButton>
        <TabButton active={tab === 'voters'} onClick={() => setTab('voters')}>
          <Users size={14} /> Votants ({voters.length})
        </TabButton>
      </div>

      {tab === 'games' && (
        <GamesTab yearId={yearId} games={games} onReload={loadAll} />
      )}
      {tab === 'import' && (
        <ImportTab yearId={yearId} onReload={loadAll} />
      )}
      {tab === 'voters' && (
        <VotersTab yearId={yearId} voters={voters} onReload={loadAll} />
      )}
    </div>
  );
}

function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
        active
          ? 'text-accent-gold bg-accent-gold/5 border-b-2 border-accent-gold'
          : 'text-white/40 hover:text-white/60'
      }`}
    >
      {children}
    </button>
  );
}

// ─── GAMES TAB ───────────────────────────────────────────
function GamesTab({ yearId, games, onReload }) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [searchingIgdb, setSearchingIgdb] = useState(null);
  const [igdbResults, setIgdbResults] = useState([]);

  async function handleAddGame() {
    if (!newName.trim()) return;
    setAdding(true);
    await addGame(yearId, { name: newName.trim(), igdbImageId: null, coverUrl: null });
    setNewName('');
    await onReload();
    setAdding(false);
  }

  async function handleDeleteGame(gameId) {
    if (!confirm('Supprimer ce jeu et tous ses votes ?')) return;
    await deleteGame(yearId, gameId);
    await onReload();
  }

  async function handleSaveEdit(gameId) {
    if (!editName.trim()) return;
    await updateGame(yearId, gameId, { name: editName.trim() });
    setEditingId(null);
    await onReload();
  }

  async function handleSearchIGDB(gameId, gameName) {
    setSearchingIgdb(gameId);
    setIgdbResults([]);
    try {
      const results = await searchIGDB(gameName);
      setIgdbResults(results || []);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleSelectCover(gameId, igdbGame) {
    await updateGame(yearId, gameId, {
      igdbId: igdbGame.id,
      igdbImageId: igdbGame.cover?.image_id || null,
    });
    setSearchingIgdb(null);
    setIgdbResults([]);
    await onReload();
  }

  return (
    <div>
      {/* Add game */}
      <div className="flex gap-3 mb-6">
        <input
          type="text"
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAddGame()}
          placeholder="Nom du jeu..."
          className="input-field flex-1"
        />
        <button
          onClick={handleAddGame}
          disabled={adding || !newName.trim()}
          className="btn-primary flex items-center gap-2 disabled:opacity-40"
        >
          <Plus size={16} /> Ajouter
        </button>
      </div>

      {/* Games list */}
      <div className="space-y-2">
        {games.map(game => {
          const coverUrl = game.igdbImageId ? getIGDBCoverUrl(game.igdbImageId, 'thumb') : null;
          const isEditing = editingId === game.id;
          const isSearching = searchingIgdb === game.id;

          return (
            <div key={game.id} className="bg-bg-tertiary/50 rounded-lg p-3">
              <div className="flex items-center gap-3">
                {/* Cover thumbnail */}
                <div className="w-10 h-14 rounded overflow-hidden shrink-0 bg-bg-primary">
                  {coverUrl ? (
                    <img src={coverUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Image size={12} className="text-white/20" />
                    </div>
                  )}
                </div>

                {/* Name */}
                <div className="flex-1 min-w-0">
                  {isEditing ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSaveEdit(game.id)}
                        className="input-field text-sm py-1.5"
                        autoFocus
                      />
                      <button onClick={() => handleSaveEdit(game.id)} className="text-green-400 hover:text-green-300">
                        <Check size={16} />
                      </button>
                      <button onClick={() => setEditingId(null)} className="text-white/40 hover:text-white/60">
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <span className="text-sm font-medium truncate block">{game.name}</span>
                  )}
                  {game.igdbImageId && (
                    <span className="text-[10px] text-green-400/50">IGDB ✓</span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleSearchIGDB(game.id, game.name)}
                    className="p-1.5 text-white/30 hover:text-accent-gold hover:bg-accent-gold/10 rounded transition-colors"
                    title="Chercher image IGDB"
                  >
                    <Search size={14} />
                  </button>
                  <button
                    onClick={() => { setEditingId(game.id); setEditName(game.name); }}
                    className="p-1.5 text-white/30 hover:text-white/60 hover:bg-white/5 rounded transition-colors"
                    title="Modifier"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    onClick={() => handleDeleteGame(game.id)}
                    className="p-1.5 text-white/30 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                    title="Supprimer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* IGDB search results */}
              {isSearching && (
                <div className="mt-3 border-t border-white/5 pt-3">
                  {igdbResults.length === 0 ? (
                    <div className="flex items-center gap-2 text-sm text-white/30">
                      <Loader2 size={14} className="animate-spin" />
                      Recherche IGDB...
                    </div>
                  ) : (
                    <div className="flex gap-3 overflow-x-auto pb-2">
                      {igdbResults.map(result => {
                        const resultCover = result.cover?.image_id
                          ? getIGDBCoverUrl(result.cover.image_id, 'cover_small')
                          : null;
                        return (
                          <button
                            key={result.id}
                            onClick={() => handleSelectCover(game.id, result)}
                            className="shrink-0 text-left hover:bg-white/5 rounded-lg p-2 transition-colors group"
                          >
                            <div className="w-16 h-22 rounded overflow-hidden mb-1 bg-bg-primary">
                              {resultCover ? (
                                <img src={resultCover} alt={result.name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-white/20 text-[10px]">?</div>
                              )}
                            </div>
                            <span className="text-[10px] text-white/50 group-hover:text-white/80 block truncate max-w-[70px]">
                              {result.name}
                            </span>
                          </button>
                        );
                      })}
                      <button
                        onClick={() => { setSearchingIgdb(null); setIgdbResults([]); }}
                        className="shrink-0 p-2 text-white/30 hover:text-white/60 text-xs self-center"
                      >
                        Annuler
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {games.length === 0 && (
          <div className="text-center py-12 text-white/30">
            Aucun jeu. Ajoute-en ou importe un CSV.
          </div>
        )}
      </div>
    </div>
  );
}

// ─── IMPORT TAB ──────────────────────────────────────────
function ImportTab({ yearId, onReload }) {
  const [csvGames, setCsvGames] = useState([]);
  const [igdbData, setIgdbData] = useState({});
  const [step, setStep] = useState('upload'); // upload -> preview -> igdb -> confirm
  const [fetchingCovers, setFetchingCovers] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState('');

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        // Try to find a "name" or "jeu" or "game" column
        const headers = results.meta.fields.map(f => f.toLowerCase().trim());
        let nameField = results.meta.fields[0]; // Default to first column

        for (const field of results.meta.fields) {
          const lower = field.toLowerCase().trim();
          if (['nom', 'name', 'jeu', 'game', 'titre', 'title'].includes(lower)) {
            nameField = field;
            break;
          }
        }

        const games = results.data
          .map(row => row[nameField]?.trim())
          .filter(Boolean)
          .filter((name, i, arr) => arr.indexOf(name) === i); // Dedupe

        setCsvGames(games);
        setStep('preview');
      },
      error: (err) => {
        alert('Erreur de parsing CSV: ' + err.message);
      },
    });
  }

  function removeGame(index) {
    setCsvGames(prev => prev.filter((_, i) => i !== index));
  }

  async function handleFetchCovers() {
    setFetchingCovers(true);
    setProgress('Recherche des images IGDB...');

    try {
      const results = await searchIGDBBatch(csvGames);
      setIgdbData(results);
      setStep('confirm');
    } catch (err) {
      alert('Erreur lors de la recherche IGDB.');
      console.error(err);
    }

    setFetchingCovers(false);
    setProgress('');
  }

  async function handleImport() {
    setImporting(true);
    const gamesToImport = csvGames.map(name => ({
      name,
      igdbId: igdbData[name]?.igdbId || null,
      igdbImageId: igdbData[name]?.coverImageId || null,
      coverUrl: null,
    }));

    await importGames(yearId, gamesToImport);
    await onReload();
    setImporting(false);
    setCsvGames([]);
    setIgdbData({});
    setStep('upload');
  }

  return (
    <div>
      {step === 'upload' && (
        <div className="card text-center py-12">
          <Upload size={40} className="mx-auto text-white/20 mb-4" />
          <p className="text-white/50 mb-2">Importe un fichier CSV avec les noms de jeux</p>
          <p className="text-white/25 text-sm mb-6">
            Le fichier doit contenir une colonne "Nom", "Jeu", "Game" ou "Name" (ou la première colonne sera utilisée)
          </p>
          <label className="btn-primary inline-flex items-center gap-2 cursor-pointer">
            <Upload size={16} /> Choisir un fichier CSV
            <input type="file" accept=".csv,.tsv,.txt" onChange={handleFile} className="hidden" />
          </label>
        </div>
      )}

      {step === 'preview' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold">
              Aperçu ({csvGames.length} jeux)
            </h3>
            <div className="flex gap-2">
              <button onClick={() => { setCsvGames([]); setStep('upload'); }} className="btn-secondary text-sm">
                Annuler
              </button>
              <button
                onClick={handleFetchCovers}
                disabled={fetchingCovers || csvGames.length === 0}
                className="btn-primary text-sm flex items-center gap-2"
              >
                {fetchingCovers ? (
                  <><Loader2 size={14} className="animate-spin" /> Recherche...</>
                ) : (
                  <><Search size={14} /> Chercher les images IGDB</>
                )}
              </button>
            </div>
          </div>

          {progress && (
            <div className="mb-4 p-3 bg-accent-gold/5 border border-accent-gold/10 rounded-lg text-accent-gold/70 text-sm">
              {progress}
            </div>
          )}

          <div className="space-y-1">
            {csvGames.map((name, i) => (
              <div key={i} className="flex items-center justify-between bg-bg-tertiary/50 rounded-lg px-3 py-2">
                <span className="text-sm">{name}</span>
                <button
                  onClick={() => removeGame(i)}
                  className="text-white/20 hover:text-red-400 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {step === 'confirm' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold">
              Vérification ({csvGames.length} jeux)
            </h3>
            <div className="flex gap-2">
              <button onClick={() => setStep('preview')} className="btn-secondary text-sm">
                Retour
              </button>
              <button
                onClick={handleImport}
                disabled={importing}
                className="btn-primary text-sm flex items-center gap-2"
              >
                {importing ? (
                  <><Loader2 size={14} className="animate-spin" /> Import...</>
                ) : (
                  <><Save size={14} /> Importer {csvGames.length} jeux</>
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            {csvGames.map((name, i) => {
              const igdb = igdbData[name];
              const coverUrl = igdb?.coverImageId ? getIGDBCoverUrl(igdb.coverImageId, 'thumb') : null;

              return (
                <div key={i} className="flex items-center gap-3 bg-bg-tertiary/50 rounded-lg px-3 py-2">
                  <div className="w-8 h-11 rounded overflow-hidden shrink-0 bg-bg-primary">
                    {coverUrl ? (
                      <img src={coverUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <AlertCircle size={10} className="text-yellow-500/50" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium truncate block">{name}</span>
                    {igdb ? (
                      <span className="text-[10px] text-green-400/60">→ {igdb.name}</span>
                    ) : (
                      <span className="text-[10px] text-yellow-500/60">Aucune image trouvée</span>
                    )}
                  </div>
                  <button
                    onClick={() => removeGame(i)}
                    className="text-white/20 hover:text-red-400 transition-colors shrink-0"
                  >
                    <X size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── VOTERS TAB ──────────────────────────────────────────
function VotersTab({ yearId, voters, onReload }) {
  const [deleting, setDeleting] = useState(null);

  async function handleDeleteVotes(username) {
    if (!confirm(`Supprimer tous les votes de "${username}" ?`)) return;
    setDeleting(username);
    await deleteVotesByUser(yearId, username);
    await onReload();
    setDeleting(null);
  }

  return (
    <div>
      {voters.length === 0 && (
        <div className="card text-center py-12 text-white/30">
          Aucun votant pour le moment.
        </div>
      )}

      <div className="space-y-2">
        {voters.map(voter => (
          <div key={voter.username} className="bg-bg-tertiary/50 rounded-lg p-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-accent-purple/10 border border-accent-purple/20 flex items-center justify-center text-xs font-display font-bold text-accent-purple">
                {voter.displayName.charAt(0).toUpperCase()}
              </div>
              <div>
                <span className="text-sm font-medium">{voter.displayName}</span>
                <span className="text-white/30 text-xs ml-2">{voter.voteCount} jeux classés</span>
              </div>
            </div>
            <button
              onClick={() => handleDeleteVotes(voter.username)}
              disabled={deleting === voter.username}
              className="btn-danger text-xs flex items-center gap-1.5"
            >
              {deleting === voter.username ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Trash2 size={12} />
              )}
              Supprimer les votes
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
