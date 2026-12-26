import { useEffect, useRef, useState } from 'react';
import { codes } from '../tournament';
import { Icon, Mark, SearchField, normalize } from './ui';

export type SearchHit = { name: string; detail: string; target: string; team?: number };

export function GlobalSearch({ index, sections }: { index: SearchHit[]; sections: SearchHit[] }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const q = normalize(query);
  const matches = q ? [...index, ...sections].map(hit => {
    const name = normalize(hit.name);
    const code = hit.team && normalize(codes[hit.team] ?? '');
    const score = name === q || code === q ? 3 : name.startsWith(q) ? 2 : name.includes(q) ? 1 : 0;
    return { hit, score };
  }).filter(({ score }) => score).sort((a, b) => b.score - a.score).slice(0, 12).map(({ hit }) => hit) : sections;
  const expanded = open && matches.length > 0;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== '/' || event.altKey || event.ctrlKey || event.metaKey ||
          (event.target as Element).closest('input, textarea, select, [contenteditable]')) return;
      event.preventDefault();
      field.current?.focus();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) panel.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [open, current, query]);

  const close = () => {
    setOpen(false);
    setCurrent(0);
  };
  const visit = (hit: SearchHit) => {
    setQuery('');
    close();
    field.current?.blur();
    const hash = '#' + hit.target;
    if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
    else location.hash = hash;
  };

  return <div className="global-search" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) close();
  }}>
    <SearchField name="Search teams or players" ref={field} id="team-search"
      rightIcon={!open && !query ? <kbd aria-hidden="true">/</kbd> : undefined} role="combobox"
      aria-expanded={expanded} aria-controls={expanded ? 'search-list' : undefined} aria-autocomplete="list"
      aria-activedescendant={expanded ? 'option-' + current : undefined} aria-keyshortcuts="/"
      value={query} onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
      onChange={value => { setQuery(value); setCurrent(0); setOpen(true); }}
      onKeyDown={e => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'Escape') { e.preventDefault(); close(); field.current?.blur(); }
        if (e.key === 'Enter' && expanded) { e.preventDefault(); visit(matches[current]); }
        if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && matches.length) {
          e.preventDefault();
          setOpen(true);
          setCurrent(i => (i + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
        }
      }} />
    {open && <div className="search-popup" ref={panel}>
      {!q && <div className="search-caption">Jump to a section</div>}
      {!matches.length ? <div className="empty" role="status">No matches. Try a team, player or section.</div> :
        <div role="listbox" id="search-list" aria-label="Search results">
          {matches.map((hit, i) => (
            <div id={'option-' + i} key={hit.target} role="option" aria-selected={i === current}
              onMouseDown={e => e.preventDefault()} onPointerMove={e => {
                if (e.pointerType === 'mouse') setCurrent(i);
              }} onClick={() => visit(hit)}>
              {hit.team && <Mark id={hit.team} size={20} />}
              <span>{hit.name}</span>
              {hit.detail ? <span className="mut">{hit.detail}</span> : <Icon name="right" />}
            </div>
          ))}
        </div>}
    </div>}
  </div>;
}
