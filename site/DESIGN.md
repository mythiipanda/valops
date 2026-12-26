# VALOPS design system

VALOPS helps readers check Valorant tournament results, inspect pre-match predictions and compare teams. Use [beUI’s brand system](https://beui.dev/brand.md) and its [React registry](https://beui.dev/docs/ai-agents). The executable tokens are in [src/styles.css](src/styles.css).

## Reading order

- Start with the event, date range and section tabs. Give standings and the grand final one reading order. Keep the matchup tool on its own tab.
- A played match shows the recorded score. Only its pre-match snapshot can describe what the model predicted. Show the snapshot date on projections. Rank tied finishers together, including when readers filter or sort.
- Use the [official tournament marks](https://valorantesports.com/en-US/event/115576361459045501) beside team names. Keep names visible. Reserve status colors for outcomes and use text as well as color.
- Keep links to sections, teams and players stable. A deep link opens the corresponding tab, roster or leaderboard page. Keep the full article and data tables in the static build.

## Type and surfaces

| Role | Family | Size / line | Weight |
| --- | --- | --- | --- |
| Event title | Plus Jakarta Sans | 30 / 36 | 500 |
| Section | Plus Jakarta Sans | 20 / 28 | 500 |
| Subsection | Plus Jakarta Sans | 16 / 24 | 500 |
| Body and labels | Inter Variable | 14 / 20 | 400, 500 |
| Caption | Inter Variable | 12 / 16 | 400, 500 |
| Changing readout | JetBrains Mono | 30 / 36 | 500 |

Use tabular figures and align numeric columns to the right. Use normal body tracking and tight heading tracking. The light page uses neutral foreground, hairline borders and near-black primary actions. Separate sections with space. Use one shadow only on floating panels.

Keep controls on a 4px grid. Use full-radius 40px buttons and fields, 32px compact actions and 16px icons. Touch inputs use 16px text. Panels have a 16px radius and 8px padding around 8px menu rows. Data marks use 2–4px corners.

## Components and checks

The MIT-licensed [registry source](src/beui/) provides Tabs, Select, Input, Button, Pagination and the Table sorting hook. Keep the site's HTML tables server-rendered so browser find, links and screen readers can reach their rows. Registry imports resolve through `@/`. The optional sounds are omitted.

Use the registry’s motion tokens. Honor reduced motion, preserve visible keyboard focus and support arrow keys, Escape and the search shortcut. Keep labels readable at phone widths. Check the 390px touch layout and a 1600px desktop after changing a component. Verify both played and projected states before publishing.
