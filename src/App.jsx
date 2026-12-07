import { useEffect, useMemo, useRef, useState } from 'react';
import { loadAll, trailerKey, ytSrc } from './api';

const GENRES = ['All', 'Series', 'Action', 'Sci‑Fi', 'Thriller', 'Drama', 'Comedy', 'Fantasy', 'Horror', 'Romance'];
const MOODS = {
  '😌 Chill': /Comedy|Romance|Family|Animation/, '🔥 Hyped': /Action|Adventure|Sci|War/,
  '🧠 Mind‑bending': /Sci|Thriller|Mystery|Crime/, '😱 Scared': /Horror|Thriller|Mystery/,
  '💕 Romantic': /Romance|Drama|Music/, '🧙 Escape': /Fantasy|Sci|Adventure|Animation/,
};
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
};
const IFRAME = { allow: 'autoplay; encrypted-media; fullscreen', referrerPolicy: 'strict-origin-when-cross-origin' };

function Poster({ m, wide, children }) {
  return (
    <div className="art" style={{ '--h': m.h, '--h2': (m.h + 70) % 360 }}>
      <img src={wide ? m.bd || m.p : m.p} alt={m.t} loading="lazy" />
      {children}
    </div>
  );
}

function Card({ m, n, inList, onOpen, onToggle, onAmb }) {
  const [play, setPlay] = useState(false);
  const [key, setKey] = useState(null);
  const timer = useRef();
  const el = useRef();
  const enter = () => {
    onAmb(m.h);
    timer.current = setTimeout(async () => { setPlay(true); setKey(await trailerKey(m)); }, 350);
  };
  const leave = () => {
    clearTimeout(timer.current); onAmb(null); setPlay(false); setKey(null);
    el.current.style.removeProperty('--rx'); el.current.style.removeProperty('--ry');
  };
  const move = (e) => {
    const r = el.current.getBoundingClientRect();
    el.current.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 18 + 'deg');
    el.current.style.setProperty('--rx', -((e.clientY - r.top) / r.height - 0.5) * 18 + 'deg');
  };
  const stop = (fn) => (e) => { e.stopPropagation(); fn(); };
  return (
    <div ref={el} className={'card' + (play ? ' play' : '')} data-n={n} style={{ '--h': m.h }}
         onMouseEnter={enter} onMouseLeave={leave} onMouseMove={move} onClick={() => onOpen(m)}>
      <Poster m={m}>{play && key && <iframe className="yc" src={ytSrc(key)} tabIndex={-1} title={m.t} {...IFRAME} />}</Poster>
      <span className="pv"><s />PREVIEW</span>
      <div className="info">
        <strong>{m.t}</strong>
        <div className="ic">
          <button aria-label="Play" onClick={stop(() => onOpen(m, true))}>▶</button>
          <button aria-label="My List" onClick={stop(() => onToggle(m))}>{inList ? '✓' : '+'}</button>
        </div>
        <span style={{ color: '#46d369' }}>{m.m}% Match</span> · {m.y} · {m.g}
      </div>
      <i className="bar" />
    </div>
  );
}

function Row({ title, items, rev, top, ...p }) {
  if (!items.length) return null;
  let a = items;
  while (a.length < 8) a = [...a, ...items];
  return (
    <section className={'row' + (top ? ' top' : '')}>
      <h2>{title}</h2>
      <div className="vp">
        <div className={'track' + (rev ? ' rev' : '')} style={{ '--s': a.length * 8 + 's' }}>
          {[...a, ...a].map((m, i) => (
            <Card key={i} m={m} n={top ? (i % a.length) + 1 : undefined} inList={p.list.has(m.t)} {...p} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Hero({ slides, onOpen }) {
  const [i, setI] = useState(0);
  const [key, setKey] = useState(null);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % slides.length), 16000);
    return () => clearInterval(t);
  }, [slides.length]);
  useEffect(() => {
    setKey(null);
    let live = true;
    const t = setTimeout(async () => { const k = await trailerKey(slides[i]); if (live) setKey(k); }, 2500);
    return () => { live = false; clearTimeout(t); };
  }, [i, slides]);
  return (
    <section className="hero" id="home">
      {slides.map((m, j) => (
        <div key={m.id} className={'slide' + (j === i ? ' on' : '')}>
          <Poster m={m} wide>{j === i && key && <iframe className="yh" src={ytSrc(key)} tabIndex={-1} title={m.t} {...IFRAME} />}</Poster>
          <div className="hc">
            <span className="tag">#{j + 1} in Movies today</span>
            <h1>{m.t}</h1>
            <div className="meta"><span className="m">{m.m}% Match</span><span>{m.y}</span><span>{m.g}</span></div>
            <p>{m.s.length > 190 ? m.s.slice(0, 190) + '…' : m.s}</p>
            <button className="btn" onClick={() => onOpen(m, true)}>▶ Play</button>
            <button className="btn g" onClick={() => onOpen(m)}>ⓘ More Info</button>
          </div>
        </div>
      ))}
      <div className="dots">{slides.map((_, j) => <i key={j} className={j === i ? 'on' : ''} onClick={() => setI(j)} />)}</div>
    </section>
  );
}

function Modal({ m, auto, onClose, inList, onToggle }) {
  const [key, setKey] = useState(null);
  const [play, setPlay] = useState(auto);
  useEffect(() => { trailerKey(m).then(setKey); }, [m]);
  return (
    <div className="modal on" onClick={onClose}>
      <div className="mb" onClick={(e) => e.stopPropagation()}>
        <div className="screen">
          <Poster m={m} wide />
          {play && key && (<>
            <iframe className="yt" src={ytSrc(key, true)} title={m.t} allowFullScreen {...IFRAME} />
            <a className="yl" href={`https://www.youtube.com/watch?v=${key}`} target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a>
          </>)}
          {play && key === null && <div className="ctl" style={{ justifyContent: 'center' }}>No trailer available</div>}
          <button className="x" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="md">
          <div>
            <span className="tag">{m.g}</span>
            <h1 style={{ fontSize: '2rem', letterSpacing: '-1px' }}>{m.t}</h1>
            <div className="meta" style={{ marginTop: 8 }}><span className="m">{m.m}% Match</span><span>{m.y}</span><span>{m.tv ? 'Series' : 'Movie'}</span></div>
            <p>{m.s}</p>
            <button className="btn" onClick={() => setPlay(true)}>▶ Play trailer</button>
            <button className="btn g" onClick={() => onToggle(m)}>{inList ? '✓ In My List' : '+ My List'}</button>
          </div>
          <dl><dt>Genre</dt><dd>{m.g}</dd><dt>Quality</dt><dd>4K Ultra HD</dd><dt>Source</dt><dd>TMDB</dd></dl>
        </div>
      </div>
    </div>
  );
}

function Panel({ onClose, children }) {
  return (
    <div className="modal on" onClick={onClose}>
      <div className="mb" onClick={(e) => e.stopPropagation()}>
        <div style={{ padding: 28, position: 'relative' }}><button className="x" onClick={onClose}>✕</button>{children}</div>
      </div>
    </div>
  );
}

function Surprise({ movies, onOpen }) {
  const [cur, setCur] = useState(movies[0]);
  const [done, setDone] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    let i = 0, d = 60, t;
    const step = () => {
      setCur(movies[(Math.random() * movies.length) | 0]);
      if (++i < 22) { d *= 1.12; t = setTimeout(step, d); } else setDone(true);
    };
    step();
    return () => clearTimeout(t);
  }, [n, movies]);
  return (<>
    <h2>🎲 Tonight’s pick</h2>
    <div style={{ width: 190, margin: '20px auto', aspectRatio: '2/3', borderRadius: 14, overflow: 'hidden' }}><Poster m={cur} /></div>
    {done && (
      <div style={{ textAlign: 'center' }}>
        <h3>{cur.t}</h3>
        <p style={{ color: 'var(--mut)', margin: '6px 0 12px' }}>{cur.m}% match · {cur.g} · {cur.y}</p>
        <button className="btn" onClick={() => onOpen(cur, true)}>▶ Watch trailer</button>
        <button className="btn g" onClick={() => { setDone(false); setN(n + 1); }}>Spin again</button>
      </div>
    )}
  </>);
}

function Wall({ movies }) {
  const cols = useMemo(() => Array.from({ length: 7 }, (_, c) => movies.filter((_, i) => i % 7 === c)), [movies]);
  return (
    <div id="wall" style={{ display: 'flex' }}>
      {cols.map((a, c) => (
        <div key={c} className={'col' + (c % 2 ? ' d' : '')}>
          {[...a, ...a].map((m, i) => <img key={i} src={m.p} alt="" />)}
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [movies, setMovies] = useState(null);
  const [q, setQ] = useState('');
  const [g, setG] = useState('All');
  const [mood, setMood] = useState(null);
  const [list, setList] = useState(() => new Set(store.get('cv-list', [])));
  const [hist, setHist] = useState(() => store.get('cv-hist', []));
  const [acc, setAcc] = useState(store.get('cv-acc', '#ff2e63'));
  const [modal, setModal] = useState(null);
  const [panel, setPanel] = useState(null);
  const [amb, setAmb] = useState(null);

  useEffect(() => { loadAll().then(setMovies); }, []);
  useEffect(() => { document.documentElement.style.setProperty('--acc', acc); store.set('cv-acc', acc); }, [acc]);
  useEffect(() => store.set('cv-list', [...list]), [list]);
  useEffect(() => store.set('cv-hist', hist), [hist]);
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') { setModal(null); setPanel(null); } };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);

  const toggle = (m) => setList((s) => { const n = new Set(s); n.has(m.t) ? n.delete(m.t) : n.add(m.t); return n; });
  const open = (m, auto = false) => { setPanel(null); setHist((h) => [m.t, ...h.filter((x) => x !== m.t)].slice(0, 12)); setModal({ m, auto }); };

  if (movies === null) return <div className="empty" style={{ paddingTop: 140 }}>Loading CineVerse…</div>;
  if (!movies.length) return (
    <div className="empty" style={{ paddingTop: 140 }}>
      <h2>Couldn’t load movies</h2>
      <p>Check that the <code>VITE_APP_TMDB_V3_API_KEY</code> environment variable is set, then rebuild.</p>
    </div>
  );

  const by = (re) => movies.filter((m) => re.test(m.g));
  const byTitle = (arr) => arr.map((t) => movies.find((m) => m.t === t)).filter(Boolean);
  const aff = {};
  [...byTitle([...list]), ...byTitle(hist)].forEach((m) => (aff[m.g] = (aff[m.g] || 0) + 1));
  const picks = Object.keys(aff).length
    ? [...movies].filter((m) => !list.has(m.t)).sort((a, b) => (aff[b.g] || 0) * 15 + b.m - (aff[a.g] || 0) * 15 - a.m).slice(0, 14) : [];
  const slides = movies.filter((m) => m.bd && !m.tv).slice(0, 5);
  const rp = { list, onOpen: open, onToggle: toggle, onAmb: setAmb };
  const filtering = q || g !== 'All' || mood;
  const results = movies.filter((m) => {
    if (mood) return MOODS[mood].test(m.g);
    if (g === 'List') return list.has(m.t);
    return (g === 'All' || m.g === g || (g === 'Series' && m.tv)) && (!q || (m.t + m.g + m.s).toLowerCase().includes(q.toLowerCase()));
  }).sort((a, b) => (mood ? b.m - a.m : 0));

  return (<>
    <Wall movies={movies} />
    <div id="amb" className={amb != null ? 'on' : ''} style={{ '--ah': amb ?? 0 }} />
    <nav>
      <div className="logo">CINEVERSE</div>
      <a href="#home" onClick={() => { setG('All'); setMood(null); setQ(''); }}>Home</a>
      <a href="#rows" onClick={() => { setG('Series'); setMood(null); }}>Series</a>
      <a href="#rows" onClick={() => { setG('List'); setMood(null); }}>My List {list.size ? `(${list.size})` : ''}</a>
      <div className="sp" />
      <button className="ib" onClick={() => setPanel('mood')}>🎭 <span className="t">Mood</span></button>
      <button className="ib" onClick={() => setPanel('surprise')}>🎲 <span className="t">Surprise</span></button>
      <label className="search">🔍<input value={q} placeholder="Search titles, genres…" aria-label="Search"
        onChange={(e) => { setQ(e.target.value); setMood(null); }} /></label>
      <input type="color" id="acc" value={acc} onChange={(e) => setAcc(e.target.value)} title="Accent color" />
      <div className="av">A</div>
    </nav>
    <main>
      <Hero slides={slides} onOpen={open} />
      <div className="chips">
        {GENRES.map((x) => <button key={x} className={'chip' + (g === x && !mood ? ' on' : '')} onClick={() => { setG(x); setMood(null); }}>{x}</button>)}
      </div>
      <div id="rows">
        {filtering ? (
          <section className="row">
            <h2>{mood ? `${mood} picks for you` : q ? `Results for “${q}”` : g === 'List' ? 'My List' : g}</h2>
            {results.length ? (
              <div className="grid">{results.map((m) => <Card key={m.id} m={m} inList={list.has(m.t)} {...rp} />)}</div>
            ) : <div className="empty">No titles found.</div>}
          </section>
        ) : (<>
          <Row title={<>🔥 Trending <span>Now</span></>} items={movies.slice(0, 20)} {...rp} />
          <Row title={<>Top 10 <span>Today</span></>} items={[...movies].sort((a, b) => b.m - a.m).slice(0, 10)} top rev {...rp} />
          <Row title={<>🕘 Recently <span>Viewed</span></>} items={byTitle(hist)} {...rp} />
          <Row title={<>✨ Picked <span>for you</span></>} items={picks} rev {...rp} />
          <Row title={<>My <span>List</span></>} items={byTitle([...list])} {...rp} />
          <Row title={<>Sci‑Fi &amp; <span>Fantasy</span></>} items={by(/Sci|Fantasy/)} rev {...rp} />
          <Row title={<>Thrillers &amp; <span>Action</span></>} items={by(/Thriller|Action|Crime/)} {...rp} />
          <Row title={<>Heart, Laughs &amp; <span>Drama</span></>} items={by(/Romance|Comedy|Drama/)} rev {...rp} />
          <Row title={<>Series <span>to binge</span></>} items={movies.filter((m) => m.tv)} {...rp} />
        </>)}
      </div>
    </main>
    <footer>© 2026 CineVerse · Movie data and images by TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.</footer>
    {modal && <Modal m={modal.m} auto={modal.auto} inList={list.has(modal.m.t)} onToggle={toggle} onClose={() => setModal(null)} />}
    {panel === 'mood' && (
      <Panel onClose={() => setPanel(null)}>
        <h2>🎭 How are you feeling?</h2>
        <div className="mg">{Object.keys(MOODS).map((k) => <button key={k} className="chip" onClick={() => { setMood(k); setPanel(null); scrollTo({ top: innerHeight * 0.85, behavior: 'smooth' }); }}>{k}</button>)}</div>
      </Panel>
    )}
    {panel === 'surprise' && <Panel onClose={() => setPanel(null)}><Surprise movies={movies} onOpen={open} /></Panel>}
  </>);
}
