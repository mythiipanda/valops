import { useEffect, useState } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/motion/tabs';

type Section = { group: string; target: string };

// The panels are static Astro HTML. A hash can also point into a collapsed
// roster or a paginated board, so reveal its panel before moving focus.
export function Sections({ pages, prospects }: { pages: Section[]; prospects: number[] }) {
  const [active, setActive] = useState(pages[0].target);
  useEffect(() => {
    function follow() {
      const id = location.hash.slice(1);
      if (id === 'main' && document.querySelector('[role=tabpanel][hidden]')) return;
      if (id.startsWith('swingrow-') && prospects.includes(Number(id.slice(9)))) {
        location.replace('#prospectrow-' + id.slice(9));
        return;
      }
      const target = document.getElementById(id);
      const panel = target?.closest('[role=tabpanel]');
      const fallback = /^(swingrow|prospectrow)-/.test(id) ? 'sec-swing' :
        id.startsWith('eloteam-') ? 'sec-power' : pages[0].target;
      const page = panel?.id.slice(5) ?? fallback;
      for (const el of document.querySelectorAll<HTMLElement>('[role=tabpanel]')) {
        el.hidden = el.id !== 'view-' + page;
      }
      setActive(page);
      if (!id) return;
      if (id === 'top' || id === page) {
        window.scrollTo(0, 0);
        document.getElementById('tab-' + page)?.focus({ preventScroll: true });
        return;
      }
      if (!target) {
        if (/^(oddsteam|eloteam)-/.test(id)) {
          requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'center' }));
        }
        return;
      }
      const details = target.closest('details');
      if (details) details.open = true;
      const focus = target.matches('details') ? target.querySelector('summary')! : target;
      if (!focus.matches('summary')) focus.tabIndex = -1;
      target.scrollIntoView({ block: target.matches('tr') ? 'center' : 'start' });
      focus.focus({ preventScroll: true });
    }
    follow();
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, [pages, prospects]);

  return <Tabs value={active} onValueChange={id => {
    // History API avoids a second native scroll to a newly visible panel.
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }}>
    <TabsList aria-label="Tournament sections">
      {pages.map(({ target, group }) =>
        <TabsTrigger key={target} value={target} id={'tab-' + target} aria-controls={'view-' + target}>
          {group}
        </TabsTrigger>)}
    </TabsList>
  </Tabs>;
}
