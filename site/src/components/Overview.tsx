import { useEffect, useState } from 'react';
import { Button } from '@/components/motion/button/base';
import { useColumnSort } from '@/components/motion/table/use-column-sort';
import { dateLabel, percent, winChances, type Club, type Standing } from '../tournament';
import { Icon, Picker, SearchField, SortTh, TeamLink, matchTeam, normalize } from './ui';

const factorLabels: Record<string, string> = {
  elo_fast_diff: 'Fast Elo', form_diff: 'Recent form', sos_diff: 'Schedule strength',
  acs_diff: 'Combat score', rating_diff: 'Player rating', rt_pistol_diff: 'Pistol rounds',
  rt_retake_diff: 'Retakes', fkfd_diff: 'Opening duels', winrate_diff: 'Series win rate',
  rest_diff: 'Days of rest', kast_diff: 'KAST', cov_diff: 'Agent coverage',
  full_diff: 'Full buys', eco_diff: 'Light buys', favlen_diff: 'Series length', elopo_diff: 'Playoff Elo',
};

type Match = { a: number; b: number; p: number; factors: { f: string; v: number }[] };

export function Matchup({ teams, matchups, asOf }: { teams: Club[]; matchups: Match[]; asOf: string }) {
  const [a, setA] = useState(teams[0].id);
  const [b, setB] = useState(teams[1].id);
  const match = matchups.find(m => m.a === a && m.b === b);
  const [chanceA, chanceB] = match ? winChances(match.p) : [];
  const scale = Math.max(0.001, ...match?.factors.map(f => Math.abs(f.v)) ?? []);
  const name = (id: number) => teams.find(t => t.id === id)?.name;
  const picker = (left: boolean) => {
    const id = left ? a : b;
    return <Picker label={left ? 'Team A' : 'Team B'} mark={id} value={String(id)}
      options={teams.map(t => [String(t.id), t.name])} disabled={String(left ? b : a)}
      onChange={value => (left ? setA : setB)(Number(value))} />;
  };
  return <>
    <div className="section-heading">
      <h2>Matchup model</h2>
      <a href="#sec-method">How it works <Icon name="right" /></a>
    </div>
    <p className="sub">Compare a hypothetical series using ratings from {dateLabel(asOf)}, 2026.</p>
    <div className="compare">
      {picker(true)}
      <Button variant="outline" size="icon" className="size-10 border-border-strong" aria-label="Swap teams" title="Swap teams"
        onClick={() => { setA(b); setB(a); }}><Icon name="swap" /></Button>
      {picker(false)}
    </div>
    {match ? <div className="prediction" aria-live="polite" aria-atomic="true">
      <div className="probabilities">
        <span><span className="sr-only">{name(a)} </span>{chanceA}</span>
        <span className="mut">Win chance</span>
        <span><span className="sr-only">{name(b)} </span>{chanceB}</span>
      </div>
      <div className="split" aria-hidden="true">
        <span style={{ width: chanceA }} /><span />
      </div>
      {match.factors.length > 0 && <div className="factors">
        <h3>Top factors</h3>
        <div className="factor-head"><span>Factor</span><span>Effect on {name(a)}</span></div>
        {match.factors.map(({ f, v }) => (
          <div key={f} className="factor">
            <span>{factorLabels[f] ?? f.replace(/_diff$/, '').replaceAll('_', ' ')}</span>
            <div className="metric">
              <div className="bar edge" aria-hidden="true">
                <i style={{ marginLeft: (50 + Math.min(0, v * 50 / scale)) + '%', width: Math.abs(v * 50 / scale) + '%' }} />
              </div>
              <span>{v > 0 ? '+' : ''}{v.toFixed(2)}</span>
            </div>
          </div>
        ))}
        <p className="footnote">Each value is a change in log odds. Positive values favor {name(a)} and negative values favor {name(b)}.</p>
      </div>}
    </div> : <p className="sub" role="status">No model for these two teams. Try a different pairing.</p>}
  </>;
}

const winRate = (t: Standing) => t.won / (t.won + t.lost || 1);

export function OddsTable({ teams, complete }: { teams: Standing[]; complete: boolean }) {
  const [q, setQ] = useState('');
  const columns = [
    { key: 'rank', header: '#', title: 'Rank', sortValue: (t: Standing) => complete ? t.place ?? Infinity : t.seed },
    { key: 'name', header: 'Team' },
    { key: 'group', header: 'Group' },
    ...complete ? [
      { key: 'series', header: 'Series', title: 'Series won and lost, sorted by difference', sortValue: (t: Standing) => t.wins - t.losses },
      { key: 'maps', header: 'Maps', title: 'Maps won and lost, sorted by difference', sortValue: (t: Standing) => t.won - t.lost },
      { key: 'rate', header: 'Map win %', sortValue: winRate },
    ] : [
      { key: 'advance', header: 'Advance', title: 'Chance to advance from groups' },
      { key: 'title', header: 'Title', title: 'Chance to win the title' },
    ],
  ];
  const { sortedRows, sort, toggleSort } = useColumnSort({
    rows: teams.filter(t => matchTeam(t, normalize(q))).map(row => ({ row, id: String(row.id) })),
    columns,
    defaultSort: complete ? { key: 'rank', direction: 'asc' } : { key: 'title', direction: 'desc' },
  });

  useEffect(() => {
    const reveal = () => { if (location.hash.startsWith('#oddsteam-')) setQ(''); };
    window.addEventListener('hashchange', reveal);
    return () => window.removeEventListener('hashchange', reveal);
  }, []);

  const label = complete ? 'Final standings' : 'Title odds';
  return <>
    <div className="section-heading">
      <h2>{label}</h2>
      <SearchField name="Filter teams" id="team-filter" value={q} onChange={setQ} />
    </div>
    <table aria-label={label} className="standings">
      <thead><tr>
        {columns.map(({ key, header, title }) => (
          <SortTh key={key} label={header} title={title} active={sort?.key === key}
            dir={sort?.direction ?? 'asc'} className={key} onClick={() => toggleSort(key)} />
        ))}
      </tr></thead>
      <tbody>
        {sortedRows.map(({ row: t }) => {
          const probability = complete ? winRate(t) : t.title;
          return <tr key={t.id} id={'oddsteam-' + t.id}>
            <td className="rank">{complete ? t.place ?? '–' : t.seed}</td>
            <td><div className="club">
              <TeamLink team={t} />
              {complete && t.place === 1 && <span className="winner" title="Champion"><Icon name="trophy" size={17} /></span>}
            </div></td>
            <td className="group">{t.group}</td>
            {complete ? <><td>{t.wins}–{t.losses}</td><td>{t.won}–{t.lost}</td></> : <td>{percent(t.advance)}</td>}
            <td className={complete ? 'rate' : 'title'}>
              <div className="metric">
                <div className="bar"><i style={{ width: percent(probability) }} /></div>
                <span>{percent(probability)}</span>
              </div>
            </td>
          </tr>;
        })}
      </tbody>
    </table>
    {!sortedRows.length && <div className="empty" role="status">
      No matching teams. <Button variant="outline" size="sm" onClick={() => setQ('')}>Clear filter</Button>
    </div>}
  </>;
}
