import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { standings, winChances } from '../src/tournament.ts';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const data = JSON.parse(read('../public/data.json'));

test('every matchup displays 100% in total and keeps the same odds after swapping', () => {
  const pairs = new Map(data.matchups.map(m => [m.a + '-' + m.b, m.p]));
  for (const a of data.teams) for (const b of data.teams) {
    if (a.id === b.id) continue;
    const key = a.id + '-' + b.id;
    const [left, right] = winChances(pairs.get(key));
    assert.equal(parseFloat(left) + parseFloat(right), 100, key);
    assert.deepEqual(winChances(pairs.get(b.id + '-' + a.id)), [right, left], key);
  }
});

test('archived prediction summary agrees with pre-match probabilities and actual winners', () => {
  const ledger = read('../../data/track/ledger.jsonl').trim().split('\n').map(line => JSON.parse(line));
  const record = data.track_record;
  assert.deepEqual(record.games, ledger);
  let correct = 0, error = 0;
  for (const game of ledger) {
    assert.ok(game.snapshot < game.date, game.series_id);
    const pickedA = game.p_a > 0.5;
    const wonA = game.winner === 'A';
    assert.equal(game.correct, pickedA === wonA, game.series_id);
    if (pickedA === wonA) correct++;
    error += (game.p_a - Number(wonA)) ** 2;
  }
  assert.equal(record.n, ledger.length);
  assert.equal(record.right, correct);
  assert.equal(record.acc, Number((correct / ledger.length).toFixed(4)));
  assert.equal(record.brier, Number((error / ledger.length).toFixed(4)));
});

test('the final standings preserve tied places and count every series once per team', () => {
  const rows = standings(data.teams, data.bracket, data.playoff_bracket);
  rows.sort((a, b) => a.place - b.place);
  assert.deepEqual(rows.map(row => row.place), [1, 2, 3, 4, 5, 5, 7, 7, 9, 9, 9, 9, 13, 13, 13, 13]);
  for (const row of rows) {
    const games = data.track_record.games.filter(g => g.team_a === row.id || g.team_b === row.id);
    assert.equal(row.wins + row.losses, games.length, row.name);
    assert.equal(row.wins, games.filter(g => g.winner_name === row.name).length, row.name);
  }
});
