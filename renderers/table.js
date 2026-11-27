function compareValues(left, right) {
  if (left === right) return 0;
  if (left === null || left === undefined) return 1;
  if (right === null || right === undefined) return -1;
  if (typeof left === 'number' && typeof right === 'number') return left - right;
  return String(left).localeCompare(String(right), 'zh-CN', { numeric: true, sensitivity: 'base' });
}

function formatCell(value, format) {
  if (value === null || value === undefined || value === '') return '—';
  if (format === 'percent' && typeof value === 'number') return new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 2 }).format(value);
  if ((format === 'number' || format === 'integer') && typeof value === 'number') {
    return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: format === 'integer' ? 0 : 6 }).format(value);
  }
  if (format === 'date') {
    const date = new Date(typeof value === 'number' ? value : `${value}T00:00:00`);
    if (!Number.isNaN(date.getTime())) return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  }
  return String(value);
}

export function TableRenderer({ block, ctx }) {
  const h = React.createElement;
  const [sort, setSort] = ctx.useCardState('table-sort', null);
  const maxRows = block.maxRows ?? 50;
  const rows = [...block.rows];
  if (sort) {
    rows.sort((left, right) => {
      const result = compareValues(left[sort.key], right[sort.key]);
      return sort.dir === 'asc' ? result : -result;
    });
  }
  const visibleRows = rows.slice(0, maxRows);
  const toggleSort = (key) => {
    setSort((current) => current?.key === key
      ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
      : { key, dir: 'asc' });
  };
  return h('figure', { className: 'dsh-genui-table-figure' },
    block.caption ? h('figcaption', null, block.caption) : null,
    h('div', { className: 'dsh-genui-table-wrap' },
      h('table', { className: 'dsh-genui-table' },
        h('thead', null, h('tr', null,
          block.columns.map((column) => {
            const numeric = column.format === 'number' || column.format === 'integer' || column.format === 'percent';
            const align = column.align || (numeric ? 'right' : 'left');
            const active = sort?.key === column.key;
            return h('th', {
              key: column.key,
              scope: 'col',
              className: `dsh-genui-table-align-${align}`,
              'aria-sort': block.sortable ? (active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined,
            }, block.sortable
              ? h('button', { type: 'button', className: 'dsh-genui-sort', onClick: () => toggleSort(column.key), 'aria-label': `按${column.title}${active && sort.dir === 'asc' ? '降序' : '升序'}排序` },
                  column.title,
                  h('span', { className: 'dsh-genui-sort-indicator', 'aria-hidden': true }, active ? (sort.dir === 'asc' ? ' ↑' : ' ↓') : ''))
              : column.title);
          }),
          block.commentable ? h('th', { key: '__comment__', scope: 'col' }, '批注') : null)),
        h('tbody', null, visibleRows.map((row, rowIndex) => h('tr', { key: rowIndex },
          block.columns.map((column) => {
            const numeric = column.format === 'number' || column.format === 'integer' || column.format === 'percent';
            const align = column.align || (numeric ? 'right' : 'left');
            return h('td', { key: column.key, className: `dsh-genui-table-align-${align}${numeric ? ' dsh-genui-numeric' : ''}` }, formatCell(row[column.key], column.format));
          }),
          block.commentable && typeof CommentInlineTrigger === 'function'
            ? h('td', { key: '__comment__' }, h(CommentInlineTrigger, {
              sessionId: ctx?.sessionId,
              targetLabel: String(row[block.columns[0]?.key] ?? `第 ${rowIndex + 1} 行`),
              source: 'table',
            }))
            : null))))),
    block.rows.length > maxRows ? h('div', { className: 'dsh-genui-table-note' }, `显示 ${visibleRows.length} / ${block.rows.length} 行`) : null);
}
