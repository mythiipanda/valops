import { useEffect, useMemo, useState } from 'react';
import { dateLabel, percent, regions, type Club } from '../tournament';
import { Button } from '@/components/motion/button/base';
import { Pagination } from '@/components/motion/pagination';
import { Picker, SearchField, SortTh, Table, TeamLink, normalize, order, toggleSort, type SortDir } from './ui';

type PowerRow = Club & { title: number; power: number; region: string; place?: number };

export function PowerTable({ teams, complete }: { teams: PowerRow[]; complete: boolean }) {
  const [region, setRegion] = useState('all');
  const [sort, setSort] = useState<{ key: 'name' | 'region' | 'power' | 'title' | 'place'; dir: SortDir }>({ key: 'power', dir: 'desc' });
  useEffect(() => {
    const reveal = () => { if (location.hash.startsWith('#eloteam-')) setRegion('all'); };
    window.addEventListener('hashchange', reveal);
    return () => window.removeEventListener('hashchange', reveal);
  }, []);
  const ranked = order(teams, t => t.power, 'desc').map((t, i) => ({ ...t, rank: i + 1 }));
  const rows = order(ranked.filter(t => region === 'all' || t.region === region),
    t => sort.key === 'region' ? regions[t.region] : t[sort.key] ?? Infinity, sort.dir);
  const head = (key: typeof sort.key, label: string) =>
    <SortTh label={label} active={sort.key === key} dir={sort.dir}
      onClick={() => setSort(s => toggleSort(s, key, ['name', 'region', 'place']))} />;
  return <>
    <div className="row island-filter">
      <Picker label="Region filter" value={region} onChange={setRegion}
        options={[['all', 'All regions'], ...Object.entries(regions)]} />
      <span className="mut" role="status">{rows.length} teams</span>
    </div>
    <Table aria-label="Team strength" className="power">
      <thead><tr>
        <th scope="col" className="position" aria-label="Power rank">#</th>
        {head('name', 'Team')}
        {head('region', 'Region')}
        {complete ? head('place', 'Place') : head('title', 'Title')}
        {head('power', 'Power')}
      </tr></thead>
      <tbody>
        {rows.map(t => <tr key={t.id} id={'eloteam-' + t.id}>
          <td className="position">{t.rank}</td>
          <td><TeamLink team={t} /></td>
          <td>{regions[t.region] ?? '–'}</td>
          <td>{complete ? t.place ?? '–' : percent(t.title)}</td>
          <td><div className="metric">
            <div className="bar"><i style={{ width: percent(t.power) }} /></div>
            <span>{percent(t.power)}</span>
          </div></td>
        </tr>)}
      </tbody>
    </Table>
  </>;
}

type SwingRow = { player_id: number; name: string; rating: number;
  role?: string; rounds: number; champs?: boolean; region?: string | null;
  team?: string };
export type SwingBoards = Record<string, SwingRow[]>;

const ROLE_LABELS: Record<string, string> =
  { D: 'Duelist', C: 'Controller', I: 'Initiator', S: 'Sentinel' };

// Static agent -> role map. Game facts, mirroring pipeline/mapcomp.py ROLE;
// swing-board rows already carry the role of the player's most-played agent
// in that pool, this is only needed to classify comp agents client-side.
const AGENT_ROLES: Record<string, string> = {
  jett: 'D', reyna: 'D', raze: 'D', yoru: 'D', phoenix: 'D',
  neon: 'D', iso: 'D', waylay: 'D',
  omen: 'C', brimstone: 'C', viper: 'C', astra: 'C',
  harbor: 'C', clove: 'C', miks: 'C',
  sova: 'I', breach: 'I', skye: 'I', kayo: 'I',
  fade: 'I', gekko: 'I', tejo: 'I',
  killjoy: 'S', cypher: 'S', sage: 'S', chamber: 'S',
  deadlock: 'S', vyse: 'S', veto: 'S',
};

const roleOfAgent = (name: string): string => AGENT_ROLES[name.toLowerCase()] ?? '?';

// One shared stage vocabulary for every section filter. Swing boards key the
// whole season as 'all', comp/strength/stats pools as 'full'; both read '2026'.
const STAGE_LABELS: Record<string, string> = {
  all: '2026', full: '2026', kickoff: 'Kickoff',
  stage1: 'Stage 1', stage2: 'Stage 2', stage3: 'Stage 3', champions: 'Champions',
};
const SWING_STAGE_IDS = ['all', 'kickoff', 'stage1', 'stage2', 'champions'];
const POOL_STAGE_IDS = ['full', 'kickoff', 'stage1', 'stage2', 'champions'];
// dna pools carry bare lists (no label), so the site keeps its own copy of
// the pool labels from pipeline/compedge.py.
const POOL_LABELS: Record<string, string> = {
  full: 'Full 2026 season', kickoff: 'Kickoff 2026', stage1: 'Stage 1 2026',
  stage2: 'Stage 2 2026', champions: 'Champions Shanghai',
};


const PAGE_SIZE = 12;

function Stage({ value, onChange, stages = POOL_STAGE_IDS }: {
  value: string; onChange: (id: string) => void; stages?: string[];
}) {
  return <Picker label="Stage" value={value} options={stages.map(id => [id, STAGE_LABELS[id]])} onChange={onChange} />;
}

export function SwingBoard({ boards, prospects = false }: { boards: SwingBoards; prospects?: boolean }) {
  const [stage, setStage] = useState('all');
  const [region, setRegion] = useState('all');
  const [role, setRole] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState<{ key: 'name' | 'rating' | 'role' | 'rounds' | 'team'; dir: SortDir }>({ key: 'rating', dir: 'desc' });

  const prefix = prospects ? 'prospectrow-' : 'swingrow-';
  const stages = prospects ? ['all', 'stage1', 'stage2', 'stage3'] : SWING_STAGE_IDS;
  const board = useMemo(() => order(boards[stage] ?? [], r => r.rating, 'desc'), [boards, stage]);
  const list = useMemo(() => {
    const q = normalize(query);
    const rows = board.map((r, i) => ({ ...r, rank: i + 1 })).filter(r =>
      (region === 'all' || r.region === region) && (role === 'all' || r.role === role) &&
      (normalize(r.name).includes(q) || normalize(r.team ?? '').includes(q)));
    return order(rows, r => sort.key === 'role' ? ROLE_LABELS[r.role ?? ''] ?? '' : r[sort.key] ?? '', sort.dir);
  }, [board, query, region, role, sort]);

  // A link to a player should work even after the reader changes stage or filters.
  useEffect(() => {
    const follow = () => {
      if (!location.hash.startsWith('#' + prefix)) return;
      const id = Number(location.hash.slice(prefix.length + 1));
      const pool = Object.keys(boards).find(k => boards[k].some(r => r.player_id === id));
      if (!pool) return;
      const rank = order(boards[pool], r => r.rating, 'desc').findIndex(r => r.player_id === id);
      setStage(pool);
      setRole('all');
      setRegion('all');
      setQuery('');
      setSort({ key: 'rating', dir: 'desc' });
      setPage(Math.floor(rank / PAGE_SIZE));
      requestAnimationFrame(() => {
        const row = document.getElementById(prefix + id);
        row?.scrollIntoView({ block: 'center' });
        row?.focus({ preventScroll: true });
      });
    };
    follow();
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, [boards, prefix]);

  const head = (key: typeof sort.key, label: string) =>
    <SortTh label={label} active={sort.key === key} dir={sort.dir} onClick={() => {
      setPage(0);
      setSort(s => toggleSort(s, key, ['name', 'role', 'team']));
    }} />;
  const start = page * PAGE_SIZE;

  return <>
    <div className="row island-filter player-filter">
      <Stage value={stage} stages={stages} onChange={v => { setStage(v); setPage(0); }} />
      {!prospects && <Picker label="Region" value={region} onChange={v => { setRegion(v); setPage(0); }}
        options={[['all', 'All regions'], ...Object.entries(regions)]} />}
      <Picker label="Role" value={role} onChange={v => { setRole(v); setPage(0); }}
        options={[['all', 'All roles'], ...Object.entries(ROLE_LABELS)]} />
      <SearchField name="Filter players" id={prefix + 'filter'} value={query} onChange={v => { setQuery(v); setPage(0); }} />
    </div>
    <Table aria-label={prospects ? 'Prospects' : 'Round Swing leaders'} className={prospects ? 'swing prospects' : 'swing'}>
      <thead><tr>
        <th scope="col">#</th>
        {head('name', 'Player')}
        {prospects && head('team', 'Team')}
        {head('rating', 'Swing')}
        {head('role', 'Role')}
        {head('rounds', 'Rounds')}
      </tr></thead>
      <tbody>
        {list.slice(start, start + PAGE_SIZE).map(p => <tr key={p.player_id} id={prefix + p.player_id} tabIndex={-1}>
          <td>{p.rank}</td><td>{p.name}{prospects && <span className="player-team">{p.team}</span>}</td>
          {prospects && <td>{p.team ?? '–'}</td>}
          <td>{p.rating > 0 ? '+' : ''}{p.rating.toFixed(2)}</td>
          <td>{ROLE_LABELS[p.role ?? ''] ?? '–'}</td>
          <td>{p.rounds.toLocaleString('en-US')}</td>
        </tr>)}
      </tbody>
    </Table>
    {list.length ? <div className="paginate">
      <span className="mut" role="status">{start + 1}–{Math.min(start + PAGE_SIZE, list.length)} of {list.length} players</span>
      {list.length > PAGE_SIZE && <Pagination page={page + 1} totalPages={Math.ceil(list.length / PAGE_SIZE)}
        aria-label={prospects ? 'Prospects pages' : 'Round Swing pages'} siblings={0} onPageChange={n => setPage(n - 1)} />}
    </div> : <div className="empty" role="status">
      No matching players. <Button variant="outline" size="sm" onClick={() => { setQuery(''); setRole('all'); setRegion('all'); setStage('all'); }}>Clear filters</Button>
    </div>}
  </>;
}

export type CompAgent = { name: string; img: string };
export type CompTeam = { team: string; w: number; l: number };
export type MapComp = { map: string; map_img: string; agents: CompAgent[];
  edge: number; edge_rate: number; w: number; l: number; maps: number;
  expected: number; pick_rate: number; top_teams: CompTeam[] };
export type MapCompPool = { label: string; n_series: number; n_maps: number;
  min_maps: number; analyzed: number; maps: MapComp[] };
export type MapCompData = { as_of: string; pools: Record<string, MapCompPool> };

export function CompBoard({ mapComps }: { mapComps: MapCompData }) {
  const [stage, setStage] = useState('full');
  const [duel, setDuel] = useState('any');
  const p = mapComps.pools[stage];
  const nDuel = (agents: CompAgent[]) => agents.filter((a) => roleOfAgent(a.name) === 'D').length;
  const comps = useMemo(() => (p?.maps ?? []).filter((m) =>
    duel === 'any' || (duel === '2' ? nDuel(m.agents) >= 2 : nDuel(m.agents) === Number(duel))
  ), [p, duel]);
  const [sel, setSel] = useState<string | undefined>(undefined);
  const c = comps.find((x) => x.map === sel) ?? comps[0];

  return (
    <div>
      <p className="sub">Each map shows the lineup with the most wins above its Elo expectation, adjusted for sample size. Through {dateLabel(mapComps.as_of)}.</p>
      <div className="row island-filter">
        <Stage value={stage} onChange={setStage} />
        <Picker label="Duelists" value={duel} onChange={setDuel}
          options={[['any', 'Any duelists'], ['0', '0 duelists'], ['1', '1 duelist'], ['2', '2+ duelists']]} />
        <span className="mut" role="status">{comps.length} {comps.length === 1 ? "map" : "maps"}</span>
      </div>
      {!p ? <p className="mut">No games in this pool yet.</p> : !c ? <p className="mut">No lineups match. Try another stage or choose “Any duelists”.</p> : (<>
      <div className="maptabs" role="group" aria-label="Select a map">
        {comps.map((m) => (
          <Button key={m.map} onClick={() => setSel(m.map)}
            variant={c.map === m.map ? 'primary' : 'outline'} size="sm" aria-pressed={c.map === m.map}>
            {m.map}
          </Button>
        ))}
      </div>
      <div className="lineup" aria-live="polite">
      <div className="compbanner" style={{ backgroundImage: `url(${c.map_img})` }}>
        <span>{c.map}</span>
      </div>
      <div className="compagents">
        {c.agents.map((a) => (
          <div className="agent" key={a.name}>
            <img src={a.img} alt="" loading="lazy" width="60" height="60" />
            <span>{a.name}</span>
          </div>
        ))}
      </div>
      </div>
      <div className="row compstats">
        <div className="cstat"><b>{c.w}–{c.l}</b><span>record · {c.maps} maps</span></div>
        <div className="cstat"><b>{c.edge > 0 ? "+" : ""}{c.edge.toFixed(1)}</b><span>wins above Elo expectation</span></div>
        <div className="cstat"><b>{(c.pick_rate * 100).toFixed(1)}%</b><span>pick rate on {c.map}</span></div>
      </div>
      </>)}
    </div>
  );
}

export type TeamMapRow = { map: string; w: number; l: number; n: number; off: number };
export type StrengthTeam = { id: number; name: string; tier1?: boolean; maps: TeamMapRow[] };
export type StrengthPool = { label: string; n_series: number; n_maps: number;
  maps: string[]; teams: StrengthTeam[] };
export type StrengthData = { as_of: string; pools: Record<string, StrengthPool> };

export function TeamMapStrength({ strength }: {
  strength: StrengthData }) {
  const [stage, setStage] = useState('full');
  const p = strength.pools[stage];
  const flagged = useMemo(() => (p?.teams ?? []).some((t) => t.tier1), [p]);
  const teams = useMemo(() =>
    (p?.teams ?? []).filter((t) => !flagged || t.tier1), [p, flagged]);
  const [teamId, setTeamId] = useState(teams[0]?.id);
  const t = teams.find(x => x.id === teamId) ?? teams[0];
  const rows = useMemo(() =>
    t ? [...t.maps].sort((a, b) => b.off - a.off || b.n - a.n) : [], [t]);
  return (
    <div>
      <p className="sub">The line marks a 50% win rate. Bars show the difference in percentage points, adjusted for sample size. Through {dateLabel(strength.as_of)}.</p>
      <div className="row island-filter">
        <Stage value={stage} onChange={setStage} />
        <Picker className="clubs" label="Team" value={String(t?.id ?? '')}
          options={teams.map(x => [String(x.id), x.name])} onChange={id => setTeamId(Number(id))} />
      </div>
      {!p ? (
        <p className="mut">No games in this pool yet.</p>
      ) : !t || rows.every((r) => r.n === 0) ? (
        <p className="mut">No maps played in this pool.</p>
      ) : (
      <Table aria-label="Map performance" className="map-strength">
        <thead><tr><th>Map</th><th>W-L</th><th>Edge</th></tr></thead>
        <tbody>
          {rows.map((r) => {
            const pct = Math.max(-100, Math.min(100, r.off * 200));
            return (
            <tr key={r.map}>
              <td>{r.map}</td>
              <td className="num">{r.n === 0 ? '–' : `${r.w}-${r.l}`}</td>
              <td>
                {r.n === 0 ? <span className="mut">–</span> : (
                <div className="metric">
                  <div className="bar edge" aria-hidden="true">
                    <i style={{ marginLeft: `${50 + Math.min(pct / 2, 0)}%`, width: `${Math.abs(pct / 2)}%` }} />
                  </div>
                  <span>{r.off > 0 ? '+' : ''}{(r.off * 100).toFixed(1)}</span>
                </div>
                )}
              </td>
            </tr>
            );
          })}
        </tbody>
      </Table>
      )}
    </div>
  );
}

export type DnaRow = { id: number; name: string; rounds: number;
  atk: number; dfn: number; pistol: number; h1: number; h2: number;
  ot: number; comeback: number; choke: number };
export type DnaPools = Record<string, DnaRow[]>;

const DNA_COLS = [
  { key: 'atk', short: 'Attack', title: 'Attack round win %' },
  { key: 'dfn', short: 'Defense', title: 'Defense round win %' },
  { key: 'pistol', short: 'Pistol', title: 'Pistol round win %' },
  { key: 'h1', short: '1st half', title: 'First-half round win %' },
  { key: 'h2', short: '2nd half', title: 'Second-half round win %' },
  { key: 'ot', short: 'OT', title: 'Share of rounds played in overtime' },
  { key: 'comeback', short: 'Comeback', title: 'Maps won after trailing by 4+ rounds' },
  { key: 'choke', short: 'Choke', title: 'Maps lost after leading by 4+ rounds' },
] as const;

export function TeamStats({ pools, asOf }: { pools: DnaPools; asOf: string }) {
  const [stage, setStage] = useState(Object.keys(pools)[0] ?? 'full');
  const [sort, setSort] = useState<{ key: 'name' | typeof DNA_COLS[number]['key']; dir: SortDir }>({ key: 'name', dir: 'asc' });
  const rows = order(pools[stage] ?? [], t => t[sort.key], sort.dir);
  const label = POOL_LABELS[stage] ?? stage;
  const [view, setView] = useState('sides');
  const lo: Record<string, number> = {}, hi: Record<string, number> = {};
  DNA_COLS.forEach(({ key }) => {
    lo[key] = Math.min(...rows.map((r) => r[key]));
    hi[key] = Math.max(...rows.map((r) => r[key]));
  });
  return (
    <div>
      <p className="sub">{label} through {dateLabel(asOf)}. Darker values mark the highest and lowest percentages in each column.</p>
      <div className="row island-filter">
        <Stage value={stage} onChange={setStage} />
        <Picker className="stats-view" label="Statistics" value={view} onChange={v => {
          setView(v);
          setSort({ key: 'name', dir: 'asc' });
        }} options={[['sides', 'Sides'], ['halves', 'Halves'], ['swings', 'Lead changes']]} />
        <span className="mut">{rows.length} teams</span>
      </div>
      {rows.length === 0 ? <p className="mut">No games in this pool yet.</p> : (
    <>
    <Table className={'stats ' + view} aria-label="Round and map percentages">
      <thead><tr>
        {[{ key: 'name' as const, short: 'Team', title: 'Team' }, ...DNA_COLS].map(({ key, short, title }) =>
          <SortTh key={key} title={title} label={short} active={sort.key === key} dir={sort.dir}
            onClick={() => setSort(s => toggleSort(s, key, ['name']))} />)}
      </tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}><td><TeamLink team={r} /></td>{DNA_COLS.map(({ key }) => (
            (r[key] === hi[key] || r[key] === lo[key])
              ? <td key={key} className="num"><strong>{r[key].toFixed(1)}%</strong></td>
              : <td key={key} className="num">{r[key].toFixed(1)}%</td>
          ))}</tr>
        ))}
      </tbody>
    </Table>
    <p className="footnote">Attack, defense, pistol and half percentages are round win rates. OT is the share of rounds in overtime. Comeback and choke measure maps won from four rounds behind or lost from four ahead.</p>
    </>
      )}
    </div>
  );
}
