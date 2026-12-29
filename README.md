# VALOPS

[Explore Champions Shanghai 2026](https://mythiipanda.github.io/valops/) · [Compare teams](https://mythiipanda.github.io/valops/#sec-matchup) · [Check the predictions](https://mythiipanda.github.io/valops/#sec-track)

VALOPS estimates the odds of a Valorant series from player ratings and recent team performance. The interactive archive covers all 34 series at Champions Shanghai. Follow a team through the bracket, compare two lineups or look up a player’s impact on round wins.

[![VALOPS tournament archive with the grand final result and standings](site/public/img/standings.png)](https://mythiipanda.github.io/valops/)

## How the predictions held up

Before the grand final, VALOPS gave LOUD a **58.5%** chance against Team Vitality. LOUD won 3–1. Across the event the model picked **18 of 34 winners** (52.9%) and scored **0.2412** on Brier, a small improvement over a constant 50% forecast (0.2500). Lower is better.

The [prediction ledger](data/track/ledger.jsonl) preserves each pre-match probability, snapshot date and outcome. The matchup tool uses the October 20 ratings, so its estimates can differ from those original picks.

For a larger test, the [training pipeline](pipeline/model.py) fits on prior years and evaluates the next season. Both evaluations exclude Champions Shanghai.

| Train through | Test | Brier | Accuracy | Series |
| --- | --- | ---: | ---: | ---: |
| 2024 | 2025 | 0.2186 | 64.3% | 504 |
| 2025 | 2026 | 0.2273 | 63.8% | 588 |

## How it works

- [Player Elo](pipeline/elo.py) follows players across transfers. Team strength combines the five players’ ratings with a penalty for lineup changes. A second rating reacts faster to recent results.
- [Round Swing](pipeline/swing.py) measures how much each kill changes the chance of winning a round. A clutch kill counts more than a cleanup kill. The leaderboard adjusts for agent choice and shrinks small samples toward average.
- [The series model](pipeline/model.py) fits logistic regression on 16 differences between teams, including fast Elo, form, schedule strength and pistol-round performance. Training on both orderings of every series without an intercept keeps the two teams’ probabilities complementary.
- [The Astro site](site/src/pages/index.astro) renders the archive as static HTML. React handles search, sorting and team comparisons using [beUI components](site/DESIGN.md).

## Run the archive

The site includes the [October 20 snapshot](site/public/data.json). Use Node.js 22.13+ to run the checks and site without Python or API keys.

```bash
cd site
npm ci
npm test
npm run dev
```

Open [localhost:4321/valops/](http://localhost:4321/valops/). Run `npm run build` to generate the static site in `site/dist/`. GitHub Pages serves the root of the `gh-pages` branch.

## Run a new simulation

The [SQLite database](data/valops.db) contains 1,861 series and 4,718 maps from LOCK//IN 2023 through Stage 2 of 2026. The Python pipeline produces a fresh projection. **Running `sim` overwrites the local site snapshot**, including the archived results and prediction record. Use a separate copy to keep the archive intact.

From the repository root, run the following commands to train and simulate using the included ratings.

```bash
python3 -m pip install -r requirements.txt
python3 run.py train
python3 run.py sim
```

To refresh the underlying data from VLR, run `python3 run.py ingest` and `python3 run.py elo` before training.
