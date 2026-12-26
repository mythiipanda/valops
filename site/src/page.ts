// The static tables share the keyboard and sort cues of the React boards.
for (const table of document.querySelectorAll<HTMLTableElement>('table.sortable')) {
  const headers = [...table.querySelectorAll('th')];
  const body = table.tBodies[0];
  const value = (cell: HTMLTableCellElement) => cell.dataset.value ?? cell.textContent!.trim().replace('%', '');
  headers.forEach((header, column) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = header.textContent;
    header.replaceChildren(button);
    button.addEventListener('click', () => {
      const ascending = header.getAttribute('aria-sort') !== 'ascending';
      const rows = [...body.rows];
      rows.sort((a, b) => {
        const av = value(a.cells[column]);
        const bv = value(b.cells[column]);
        if (av === '–' || bv === '–') return Number(av === '–') - Number(bv === '–');
        const diff = Number(av) - Number(bv);
        return (Number.isNaN(diff) ? av.localeCompare(bv) : diff) * (ascending ? 1 : -1);
      });
      body.append(...rows);
      headers.forEach(h => h.removeAttribute('aria-sort'));
      header.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
    });
  });
}
