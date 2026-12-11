import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Check,
  Crown,
  Download,
  Flag,
  Maximize,
  Medal,
  Minus,
  MousePointer2,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  activeMatch,
  createTournament,
  finishMatch,
  nextMatch,
  restoreTournament,
  type Meme,
  type Tournament,
} from './tournament';
import './memeageddon.css';

const storageKey = 'milabowl-memeageddon-v1';
const ranks = ['1st', '2nd', '3rd'];

function CelebrationEffects() {
  return (
    <div className="celebration-effects" aria-hidden="true">
      <div className="confetti">
        {Array.from({ length: 112 }, (_, index) => (
          <i
            key={index}
            style={{
              left: `${(index * 37) % 100}%`,
              animationDelay: `${(index % 17) * -0.37}s`,
              animationDuration: `${4 + (index % 6) * 0.6}s`,
              width: `${5 + (index % 5)}px`,
              height: `${9 + (index % 9)}px`,
            }}
          />
        ))}
      </div>
      <div className="fireworks">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="firework"
            style={{
              left: `${[12, 86, 24, 76, 8, 92][index]}%`,
              top: `${[18, 30, 62, 72, 88, 8][index]}%`,
              animationDelay: `${index * -0.8}s`,
            }}
          >
            {Array.from({ length: 18 }, (_, ray) => (
              <span key={ray} style={{ transform: `rotate(${ray * 20}deg)` }}>
                <i />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Memeageddon({
  seasons,
}: {
  seasons: Record<string, Meme[]>;
}) {
  const seasonNames = Object.keys(seasons).sort().reverse();
  const [season, setSeason] = useState(seasonNames[0] ?? '');
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [tiedWinner, setTiedWinner] = useState('');
  const [expanded, setExpanded] = useState<Meme | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const pool = seasons[season] ?? [];

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const restored = restoreTournament(saved, seasons);
        setTournament(restored);
        setSeason(restored.season);
      }
    } catch (reason) {
      setWarning(
        reason instanceof Error
          ? reason.message
          : 'Saved progress could not be restored.'
      );
    }
    setReady(true);
  }, [seasons]);

  useEffect(() => {
    if (!ready) return;
    try {
      if (tournament)
        localStorage.setItem(storageKey, JSON.stringify(tournament));
    } catch {
      setWarning(
        'Browser storage is unavailable. Export progress before closing this page.'
      );
    }
  }, [tournament, ready]);

  useEffect(() => {
    if (expanded) dialog.current?.showModal();
  }, [expanded]);

  function act(action: () => Tournament) {
    try {
      setTournament(action());
      setError('');
      setTiedWinner('');
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'The match could not be updated.'
      );
    }
  }

  function reset() {
    if (!window.confirm('Replace this tournament and its saved scores?'))
      return;
    try {
      localStorage.removeItem(storageKey);
      setWarning('');
    } catch {
      setWarning('Saved progress could not be cleared from this browser.');
    }
    setTournament(null);
    setError('');
    setTiedWinner('');
  }

  function exportProgress() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(tournament)], { type: 'application/json' })
    );
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `memeageddon-${season}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function score(id: string, value: number) {
    if (!tournament || tournament.phase !== 'voting') return;
    if (!Number.isSafeInteger(value) || value < 0) return;
    const updated = structuredClone(tournament);
    activeMatch(updated).scores[id] = value;
    setTournament(updated);
    setError('');
  }

  function choose(method: 'votes' | 'selection', selection?: string) {
    if (!tournament || tournament.phase !== 'voting') return;
    const updated = structuredClone(tournament);
    Object.assign(activeMatch(updated), { method, selection });
    setTournament(updated);
    setError('');
  }

  const match = tournament ? activeMatch(tournament) : null;
  const picking = match?.method === 'selection';
  const highest = match ? Math.max(...Object.values(match.scores)) : 0;
  const leaders =
    match?.entrants.filter((id) => match.scores[id] === highest) ?? [];
  const visible =
    tournament?.phase === 'revote' ? leaders : (match?.entrants ?? []);
  const total = match
    ? Object.values(match.scores).reduce((sum, votes) => sum + votes, 0)
    : 0;
  const byId = new Map(
    (tournament?.memes ?? pool).map((meme) => [meme.id, meme])
  );
  const label = (id: string) =>
    `Meme ${String((tournament?.memes ?? pool).findIndex((meme) => meme.id === id) + 1).padStart(2, '0')}`;
  const revealOrder = tournament
    ? [2, 1, 0].filter((rank) => tournament.podium[rank])
    : [];
  const revealedRanks = revealOrder.slice(0, tournament?.revealed ?? 0);
  const completed =
    tournament?.stages
      .flat()
      .filter((entry) => entry.winner && entry.title !== 'Bye').length ?? 0;

  return (
    <main className="memeageddon">
      <header className="champ-header">
        <div>
          <a className="back-link" href="/memes">
            Milabowl / Memes
          </a>
          <h1>
            Memeageddon<span>.</span>
          </h1>
        </div>
        <div className="header-actions">
          <span className="edition">
            {tournament?.season ?? season} EDITION
          </span>
          <button
            className="icon-button"
            title="Import progress"
            aria-label="Import progress"
            onClick={() => importInput.current?.click()}
          >
            <Upload size={19} />
          </button>
          {tournament && (
            <>
              <button
                className="icon-button"
                title="Export progress"
                aria-label="Export progress"
                onClick={exportProgress}
              >
                <Download size={19} />
              </button>
              <button
                className="icon-button"
                title="New tournament"
                aria-label="New tournament"
                onClick={reset}
              >
                <RotateCcw size={19} />
              </button>
            </>
          )}
          <input
            ref={importInput}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (
                !file ||
                (tournament &&
                  !window.confirm(
                    'Replace this tournament with imported progress?'
                  ))
              )
                return;
              try {
                if (file.size > 2_000_000)
                  throw new Error('The progress file is too large.');
                const restored = restoreTournament(await file.text(), seasons);
                setSeason(restored.season);
                act(() => restored);
              } catch (reason) {
                setError(
                  reason instanceof Error
                    ? reason.message
                    : 'Invalid progress file.'
                );
              }
            }}
          />
        </div>
      </header>

      {warning && (
        <p className="notice" role="status">
          {warning}
        </p>
      )}
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}

      {!tournament ? (
        <>
          <section className="setup-band">
            <div className="setup-controls">
              <label htmlFor="season">Season</label>
              <select
                id="season"
                value={season}
                onChange={(event) => {
                  setSeason(event.target.value);
                  setError('');
                }}
              >
                {seasonNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <div className="pool-count">
                <strong>{pool.length}</strong>
                <span>qualified memes</span>
              </div>
              <button
                className="primary-button"
                disabled={!ready || pool.length < 2}
                onClick={() => act(() => createTournament(pool, season))}
              >
                <Shuffle size={20} />
                Unleash Memeageddon
              </button>
            </div>
            {pool.length === 0 && (
              <p className="notice">No qualified memes for this season.</p>
            )}
          </section>
          <section className="pool-grid" aria-label="Qualified memes">
            {pool.map((meme, index) => (
              <button
                key={meme.id}
                className="pool-image"
                aria-label={`Enlarge meme ${index + 1}`}
                onClick={() => setExpanded(meme)}
              >
                <img
                  src={meme.src}
                  alt={`Qualified meme ${index + 1}`}
                  loading="lazy"
                />
                <span>{String(index + 1).padStart(2, '0')}</span>
              </button>
            ))}
          </section>
        </>
      ) : tournament.phase === 'celebration' ? (
        <section className="celebration" aria-label="Champion celebration">
          <CelebrationEffects />
          <span className="champion-badge">
            <Crown size={16} />
            MEMEAGEDDON CHAMPION
          </span>
          <Trophy
            className="celebration-trophy"
            strokeWidth={1.2}
            aria-hidden="true"
          />
          <p className="eyebrow">{season} / THE ROOM HAS SPOKEN</p>
          <h2>
            All hail
            <br />
            the meme.
          </h2>
          <img
            className="champion-image"
            src={byId.get(tournament.podium[0])!.src}
            alt="The winning meme"
          />
          <button
            className="primary-button"
            onClick={() => setTournament({ ...tournament, phase: 'podium' })}
          >
            Reveal the podium
            <ArrowRight size={20} />
          </button>
        </section>
      ) : tournament.phase === 'podium' ? (
        <section className="podium-section" aria-label="Final standings">
          <CelebrationEffects key={tournament.revealed} />
          <p className="eyebrow">{season} / FINAL STANDINGS</p>
          <h2>The meme elite.</h2>
          <div className="podium-grid" aria-live="polite">
            {[1, 0, 2]
              .filter((rank) => tournament.podium[rank])
              .map((rank) => {
                const meme = byId.get(tournament.podium[rank])!;
                const revealed = revealedRanks.includes(rank);
                return (
                  <article
                    key={rank}
                    className={`podium-entry place-${rank + 1} ${revealed ? 'is-revealed' : ''}`}
                  >
                    <div className="podium-crest">
                      {rank === 0 ? <Crown size={32} /> : <Medal size={26} />}
                    </div>
                    <div className="podium-art">
                      {revealed ? (
                        <img
                          src={meme.src}
                          alt={`${ranks[rank]} place meme by ${meme.owner}`}
                        />
                      ) : (
                        <Trophy size={48} aria-label="Not revealed" />
                      )}
                    </div>
                    <div className="podium-name">
                      <span>{ranks[rank]}</span>
                      <h3>{revealed ? meme.owner : '???'}</h3>
                      {revealed && <p>{label(meme.id)}</p>}
                    </div>
                  </article>
                );
              })}
          </div>
          {tournament.revealed < revealOrder.length && (
            <button
              className="primary-button"
              onClick={() =>
                setTournament({
                  ...tournament,
                  revealed: tournament.revealed + 1,
                })
              }
            >
              <Crown size={20} />
              Reveal {ranks[revealOrder[tournament.revealed]]} place
            </button>
          )}
          {tournament.revealed >= revealOrder.length && (
            <p className="podium-complete">
              <Check size={20} />
              Memeageddon {season}. Settled.
            </p>
          )}
        </section>
      ) : (
        match && (
          <>
            <section className="match-heading" aria-live="polite">
              <div>
                <p className="eyebrow">
                  {tournament.stage === 0
                    ? 'OPENING STAGE'
                    : `STAGE ${tournament.stage + 1}`}{' '}
                  / MATCH {tournament.match + 1} OF{' '}
                  {tournament.stages[tournament.stage].length}
                </p>
                <h2>
                  {tournament.phase === 'revote' ? 'Revote' : match.title}
                </h2>
              </div>
              <span className={`match-status ${tournament.phase}`}>
                <span />
                {tournament.phase === 'voting'
                  ? 'Voting open'
                  : tournament.phase === 'revote'
                    ? 'Tied leaders only'
                    : 'Result locked'}
              </span>
            </section>
            {tournament.phase === 'voting' && (
              <div
                className="decision-mode"
                role="group"
                aria-label="Match decision method"
              >
                <button aria-pressed={!picking} onClick={() => choose('votes')}>
                  <BarChart3 size={18} />
                  Vote totals
                </button>
                <button
                  aria-pressed={picking}
                  onClick={() => choose('selection')}
                >
                  <MousePointer2 size={18} />
                  Pick winner
                </button>
              </div>
            )}
            {tournament.excluded > 0 && tournament.stage === 0 && (
              <p className="notice">
                {tournament.excluded} surplus{' '}
                {tournament.excluded === 1 ? 'meme was' : 'memes were'} left out
                to keep every owner at or below 50% of each group.
              </p>
            )}
            <section
              className={`match-grid count-${visible.length}`}
              aria-label={
                tournament.phase === 'revote'
                  ? 'Revote candidates'
                  : 'Active match'
              }
            >
              {visible.map((id) => {
                const meme = byId.get(id)!;
                const winner = match.winner === id;
                const percentage =
                  total > 0 ? (match.scores[id] / total) * 100 : 0;
                return (
                  <article
                    key={id}
                    className={`meme-entry ${winner ? 'winner' : ''} ${(picking && match.selection === id) || (tournament.phase === 'revote' && tiedWinner === id) ? 'selected-entry' : ''}`}
                  >
                    <div className="entry-heading">
                      <h3>{label(id)}</h3>
                      {winner || (picking && match.selection === id) ? (
                        <span className="winner-label">
                          <Trophy size={16} />
                          {winner ? 'Winner' : 'Selected'}
                        </span>
                      ) : (
                        <span className="anonymous">Anonymous</span>
                      )}
                    </div>
                    <div className="meme-media">
                      <button
                        className="meme-art"
                        aria-label={`${tournament.phase === 'voting' && picking ? 'Select' : tournament.phase === 'revote' ? 'Select revote winner' : 'Enlarge'} ${label(id)}`}
                        aria-pressed={
                          tournament.phase === 'voting' && picking
                            ? match.selection === id
                            : tournament.phase === 'revote'
                              ? tiedWinner === id
                              : undefined
                        }
                        onClick={() => {
                          if (tournament.phase === 'voting' && picking)
                            choose('selection', id);
                          else if (tournament.phase === 'revote')
                            setTiedWinner(id);
                          else setExpanded(meme);
                        }}
                      >
                        <img src={meme.src} alt={label(id)} />
                      </button>
                      <button
                        className="zoom-icon icon-button"
                        title={`Enlarge ${label(id)}`}
                        aria-label={`Zoom ${label(id)}`}
                        onClick={() => setExpanded(meme)}
                      >
                        <Maximize size={18} />
                      </button>
                    </div>
                    {picking ? (
                      <p className="selection-result">
                        {winner ? (
                          <>
                            <Check size={18} />
                            Selected winner
                          </>
                        ) : tournament.phase === 'result' ? (
                          'Not selected'
                        ) : match.selection === id ? (
                          <>
                            <Check size={18} />
                            Ready to confirm
                          </>
                        ) : (
                          'Awaiting selection'
                        )}
                      </p>
                    ) : tournament.phase === 'voting' ? (
                      <div className="score-controls">
                        <span>Votes</span>
                        <div className="stepper">
                          <button
                            title={`Remove vote from ${label(id)}`}
                            aria-label={`Remove vote from ${label(id)}`}
                            disabled={match.scores[id] === 0}
                            onClick={() => score(id, match.scores[id] - 1)}
                          >
                            <Minus size={18} />
                          </button>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            aria-label={`Votes for ${label(id)}`}
                            value={match.scores[id]}
                            onFocus={(event) => event.target.select()}
                            onChange={(event) =>
                              score(id, Number(event.target.value))
                            }
                          />
                          <button
                            title={`Add vote to ${label(id)}`}
                            aria-label={`Add vote to ${label(id)}`}
                            onClick={() => score(id, match.scores[id] + 1)}
                          >
                            <Plus size={18} />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="vote-result">
                        <div>
                          <strong>{match.scores[id]} votes</strong>
                          <span>{percentage.toFixed(1)}%</span>
                        </div>
                        <progress
                          max="100"
                          value={percentage}
                          aria-label={`${label(id)} vote share`}
                        />
                      </div>
                    )}
                    {tournament.phase === 'revote' && (
                      <label className="revote-choice">
                        <input
                          type="radio"
                          name="revote-winner"
                          checked={tiedWinner === id}
                          onChange={() => setTiedWinner(id)}
                        />
                        {label(id)} wins the revote
                      </label>
                    )}
                    {id === tournament.podium[2] &&
                      tournament.revealed >= 1 && (
                        <p className="bronze-reveal">
                          <Medal size={18} />
                          3rd place: {meme.owner}
                        </p>
                      )}
                  </article>
                );
              })}
            </section>
            <footer className="match-footer">
              <div className="vote-total">
                {picking ? (
                  <span>
                    {match.selection
                      ? `${label(match.selection)} selected`
                      : 'No winner selected'}
                  </span>
                ) : (
                  <>
                    <strong>{total}</strong>
                    <span>total votes</span>
                  </>
                )}
              </div>
              {tournament.phase === 'voting' && (
                <button
                  className="primary-button"
                  disabled={picking && !match.selection}
                  onClick={() =>
                    act(() =>
                      !picking && highest > 0 && leaders.length > 1
                        ? { ...tournament, phase: 'revote' }
                        : finishMatch(tournament)
                    )
                  }
                >
                  <Flag size={19} />
                  {picking ? 'Confirm winner & end match' : 'End match'}
                </button>
              )}
              {tournament.phase === 'revote' && (
                <button
                  className="primary-button"
                  disabled={!tiedWinner}
                  onClick={() => act(() => finishMatch(tournament, tiedWinner))}
                >
                  <Check size={19} />
                  Confirm revote winner
                </button>
              )}
              {tournament.phase === 'result' && (
                <button
                  className="primary-button"
                  onClick={() => act(() => nextMatch(tournament))}
                >
                  <Play size={19} />
                  Start next match
                </button>
              )}
            </footer>
            {tournament.podium[2] &&
              tournament.revealed >= 1 &&
              !match.entrants.includes(tournament.podium[2]) && (
                <p className="bronze-reveal">
                  <Medal size={20} />
                  3rd place: {byId.get(tournament.podium[2])!.owner} /{' '}
                  {label(tournament.podium[2])}
                </p>
              )}
            <details className="bracket">
              <summary>
                Tournament draw <span>{completed} matches decided</span>
              </summary>
              <div className="bracket-stages">
                {tournament.stages.map((stage, index) => (
                  <section key={index}>
                    <h3>{index === 0 ? 'Groups' : `Stage ${index + 1}`}</h3>
                    {stage.map((entry) => (
                      <div key={entry.id} className="bracket-match">
                        <strong>{entry.title}</strong>
                        {entry.entrants.map((id) => (
                          <p
                            key={id}
                            className={
                              entry.winner === id ? 'bracket-winner' : ''
                            }
                          >
                            <span>{label(id)}</span>
                            <span>
                              {entry.winner === id && <Check size={14} />}
                              {entry.title === 'Bye'
                                ? 'BYE'
                                : entry.method === 'selection'
                                  ? entry.winner === id
                                    ? 'WIN'
                                    : '-'
                                  : entry.scores[id]}
                            </span>
                          </p>
                        ))}
                      </div>
                    ))}
                  </section>
                ))}
              </div>
            </details>
          </>
        )
      )}

      <dialog
        ref={dialog}
        className="meme-dialog"
        onClose={() => setExpanded(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <button
          className="icon-button close-dialog"
          title="Close image"
          aria-label="Close image"
          onClick={() => dialog.current?.close()}
        >
          <X size={24} />
        </button>
        {expanded && <img src={expanded.src} alt="Enlarged tournament meme" />}
      </dialog>
    </main>
  );
}
