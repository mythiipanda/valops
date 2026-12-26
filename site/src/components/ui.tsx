import type { ComponentProps } from 'react';
import { ArrowDown, ArrowLeftRight, ArrowRight, ArrowUp, CalendarDays, ChevronDown, Clock, Search, Trophy } from 'lucide-react';
import { Input } from '@/components/motion/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/motion/select';
import { codes, type Club } from '../tournament';

const icons = {
  search: Search, swap: ArrowLeftRight, down: ArrowDown, up: ArrowUp,
  right: ArrowRight, chevron: ChevronDown, trophy: Trophy, clock: Clock, calendar: CalendarDays,
};

export function Icon({ name, size = 16 }: { name: keyof typeof icons; size?: number }) {
  const Glyph = icons[name];
  return <Glyph aria-hidden="true" size={size} strokeWidth={1.75} />;
}

export function Mark({ id, size = 24 }: { id: number; size?: number }) {
  const code = codes[id];
  return code && <img className="mark" data-code={code} alt="" width={size} height={size}
    src={`/valops/img/teams/${code}.png`} />;
}

export function TeamLink({ team }: { team: Club }) {
  return <a className="team-link" href={'#teamcard-' + team.id}>
    <Mark id={team.id} />{team.name}
  </a>;
}

export function SearchField({ name, ...props }: ComponentProps<typeof Input> & { name: string }) {
  return <Input className="search-field" leftIcon={<Search />} type="search" aria-label={name}
    placeholder={name} autoComplete="off"
    classNames={{ field: 'h-10 border-border-strong', input: 'text-sm placeholder:text-muted-foreground' }}
    {...props} />;
}

export function Picker({ label, value, options, disabled, onChange, mark, className }: {
  label: string; value: string; options: [string, string][]; disabled?: string;
  onChange: (value: string) => void; mark?: number; className?: string;
}) {
  return <Select className={'picker ' + (className ?? '')} value={value} onValueChange={onChange}>
    <SelectTrigger className="border-border-strong hover:border-foreground/30">
      <span className="sr-only">{label} </span>
      {mark && <Mark id={mark} size={20} />}
      <SelectValue placeholder={options.find(([id]) => id === value)?.[1]} />
    </SelectTrigger>
    <SelectContent className={mark || className === 'clubs' ? 'min-w-56' : 'min-w-40'}>
      {options.map(([id, name]) => <SelectItem key={id} value={id} disabled={id === disabled}>{name}</SelectItem>)}
    </SelectContent>
  </Select>;
}

export function Table({ 'aria-label': label, ...props }: ComponentProps<'table'> & { 'aria-label': string }) {
  return <div className="table-scroll" data-slot="table-container" role="region" aria-label={label}>
    <table data-slot="table" aria-label={label} {...props} />
  </div>;
}

export type SortDir = 'asc' | 'desc';

export function order<T>(rows: T[], get: (row: T) => number | string, dir: SortDir): T[] {
  const mul = dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = get(a), vb = get(b);
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * mul;
    return String(va ?? '').localeCompare(String(vb ?? '')) * mul;
  });
}

export function SortTh({ label, active, dir, onClick, title, className }: {
  label: string; active: boolean; dir: SortDir; onClick: () => void; title?: string; className?: string;
}) {
  return <th scope="col" className={className} aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}>
    <button type="button" onClick={onClick} title={title} aria-label={title ?? label}>
      {label}<Icon name={active && dir === 'asc' ? 'up' : 'down'} size={14} />
    </button>
  </th>;
}

export function toggleSort<K extends string>(cur: { key: K; dir: SortDir }, key: K, ascDefault: K[]) {
  const asc = cur.key === key ? cur.dir === 'desc' : ascDefault.includes(key);
  return { key, dir: (asc ? 'asc' : 'desc') as SortDir };
}

export function normalize(value: string) {
  return value.trim().normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase();
}

export function matchTeam(team: Club, query: string) {
  return normalize(team.name).includes(query) || normalize(codes[team.id] ?? '').includes(query);
}
