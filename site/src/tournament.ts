export type Club = { id: number; name: string };
export type Team = Club & {
  title: number; advance: number; group: string;
  roster: (Club & { elo: number })[];
};
export type Series = {
  a: number; b: number; w: number; l: number; pw: number;
  played: boolean; conditional?: boolean; date?: string;
  score_a: number; score_b: number;
  pre_pick: number; pre_p: number | null; hit: boolean;
};
export type Group = {
  gsl: { openers: Series[]; winners: Series; elim: Series; decider: Series };
  odds: (Club & { adv: number; first: number; second: number })[];
};
export type Playoffs = {
  rounds: { id: string; label: string; date: string; bo: number; slots: Series[] }[];
  odds: (Club & { title: number; final: number })[];
  elim: number[];
};

export const regions: Record<string, string> = {
  AM: 'Americas', EMEA: 'EMEA', PAC: 'Pacific', CN: 'China',
};

// Event broadcast codes and marks from Riot's Champions Shanghai event page.
// https://valorantesports.com/en-US/event/115576361459045501
export const codes: Record<number, string> = {
  14: 'T1', 120: '100T', 474: 'TL', 624: 'PRX', 731: 'TYL', 918: 'GE',
  1034: 'NRG', 1120: 'EDG', 1184: 'FUT', 2059: 'VIT', 6961: 'LOUD',
  8877: 'KC', 11058: 'G2', 11060: 'NS', 13576: 'JDG', 13581: 'XLG',
};

export const percent = (value: number) => (100 * value).toFixed(1) + '%';

// Round the favorite once so swapping sides preserves both labels and their sum.
export function winChances(p: number) {
  const favorite = Math.round(Math.max(p, 1 - p) * 1000);
  const left = p >= 0.5 ? favorite : 1000 - favorite;
  return [percent(left / 1000), percent((1000 - left) / 1000)];
}

export const dateLabel = (date: string) => new Date(date).toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', timeZone: 'UTC',
});

export function standings(teams: Team[], groups: Record<string, Group>, playoffs?: Playoffs) {
  const games: Series[] = [];
  const places = new Map<number, number>();
  for (const { gsl } of Object.values(groups)) {
    games.push(...gsl.openers, gsl.winners, gsl.elim, gsl.decider);
    if (gsl.elim.played) places.set(gsl.elim.l, 13);
    if (gsl.decider.played) places.set(gsl.decider.l, 9);
  }
  // A loss only ends a playoff run in the lower bracket or the grand final.
  const finish: Record<string, number> = { lr1: 7, lr2: 5, lr3: 4, lf: 3, gf: 2 };
  for (const { id, slots } of playoffs?.rounds ?? []) {
    games.push(...slots);
    for (const match of slots) {
      if (!match.played) continue;
      if (finish[id]) places.set(match.l, finish[id]);
      if (id === 'gf') places.set(match.w, 1);
    }
  }

  return teams.map(({ id, name, group, title, advance }, index) => {
    const played = games.filter(g => g.played && (g.a === id || g.b === id));
    const wins = played.filter(g => g.w === id).length;
    const won = played.reduce((n, g) => n + (g.a === id ? g.score_a : g.score_b), 0);
    const lost = played.reduce((n, g) => n + (g.a === id ? g.score_b : g.score_a), 0);
    return {
      id, name, group, title, advance, place: places.get(id), seed: index + 1,
      wins, losses: played.length - wins, won, lost,
    };
  });
}

export type Standing = ReturnType<typeof standings>[number];
