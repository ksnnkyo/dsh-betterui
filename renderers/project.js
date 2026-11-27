export function ChangesRenderer({ block, ctx }) {
  const h = React.createElement;
  const toneMap = { added: 'success', modified: 'info', deleted: 'error', renamed: 'warn' };
  const labelMap = { added: 'A', modified: 'M', deleted: 'D', renamed: 'R' };
  return h('div', { className: 'dsh-genui-changes' },
    block.title ? h('div', { className: 'dsh-genui-section-title' }, ctx.interpolate(block.title)) : null,
    h('ul', { className: 'dsh-genui-changes-list' }, block.files.map((file, idx) => {
      const status = file.status || 'modified';
      return h('li', { key: idx },
        h('span', { className: `dsh-genui-badge dsh-genui-tone-${toneMap[status] || 'neutral'}` }, labelMap[status] || status),
        h('code', { className: 'dsh-genui-file-path' }, file.path),
        h('span', { className: 'dsh-genui-diff-counts' },
          file.additions !== undefined ? h('span', { className: 'is-add' }, `+${file.additions}`) : null,
          file.deletions !== undefined ? h('span', { className: 'is-del' }, `-${file.deletions}`) : null));
    })));
}

export function CommitsRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('ul', { className: 'dsh-genui-commits' }, block.items.map((item, idx) => h('li', { key: idx },
    h('code', { className: 'dsh-genui-commit-sha' }, item.sha.slice(0, 10)),
    h('span', { className: 'dsh-genui-commit-msg' }, ctx.interpolate(item.message)),
    item.author || item.at
      ? h('span', { className: 'dsh-genui-stat-hint' }, [item.author, item.at].filter(Boolean).join(' · '))
      : null)));
}

export function PullRequestRenderer({ block, ctx }) {
  const h = React.createElement;
  const state = block.state || 'open';
  const toneMap = { open: 'success', merged: 'info', draft: 'neutral', closed: 'error' };
  return h('div', { className: `dsh-genui-pr dsh-genui-tone-${toneMap[state] || 'neutral'}` },
    h('div', { className: 'dsh-genui-pr-head' },
      h('span', { className: `dsh-genui-badge dsh-genui-tone-${toneMap[state] || 'neutral'}` }, state),
      block.number !== undefined ? h('code', null, `#${block.number}`) : null,
      h('strong', null, ctx.interpolate(block.title))),
    h('div', { className: 'dsh-genui-pr-meta' },
      block.author ? h('span', null, `作者：${block.author}`) : null,
      block.branch ? h('code', null, block.branch) : null,
      block.additions !== undefined || block.deletions !== undefined
        ? h('span', { className: 'dsh-genui-diff-counts' },
          block.additions !== undefined ? h('span', { className: 'is-add' }, `+${block.additions}`) : null,
          block.deletions !== undefined ? h('span', { className: 'is-del' }, `-${block.deletions}`) : null)
        : null,
      block.checks ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-success' }, block.checks) : null));
}

export function ThreadsRenderer({ block, ctx }) {
  const h = React.createElement;
  return h('div', { className: 'dsh-genui-threads' }, block.items.map((thread, idx) => h('details', { key: idx, className: 'dsh-genui-thread', open: !thread.resolved },
    h('summary', null,
      h('span', { className: `dsh-genui-badge dsh-genui-tone-${thread.resolved ? 'success' : 'warn'}` }, thread.resolved ? '已解决' : '讨论中'),
      h('strong', null, ctx.interpolate(thread.title)),
      thread.file ? h('code', { className: 'dsh-genui-source-ref' }, thread.file) : null),
    h('ul', { className: 'dsh-genui-thread-msgs' }, thread.messages.map((msg, mIdx) => h('li', { key: mIdx },
      h('strong', null, `${msg.author}：`),
      h('span', null, ctx.interpolate(msg.text))))))));
}

export function TestsRenderer({ block, ctx }) {
  const h = React.createElement;
  const [filter, setFilter] = React.useState('all');
  const skipped = block.skipped || 0;
  const cases = (block.cases || []).filter((c) => filter === 'all' || c.status === filter);
  return h('div', { className: 'dsh-genui-tests' },
    h('div', { className: 'dsh-genui-tests-head' },
      h('strong', null, ctx.interpolate(block.suite || '测试结果')),
      h('div', { className: 'dsh-genui-tests-badges' },
        h('span', { className: 'dsh-genui-badge dsh-genui-tone-success' }, `通过 ${block.passed}`),
        h('span', { className: `dsh-genui-badge dsh-genui-tone-${block.failed > 0 ? 'error' : 'neutral'}` }, `失败 ${block.failed}`),
        skipped ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-warn' }, `跳过 ${skipped}`) : null,
        block.duration ? h('span', { className: 'dsh-genui-stat-hint' }, block.duration) : null)),
    block.cases?.length
      ? h('div', { className: 'dsh-genui-filter-bar' }, ['all', 'pass', 'fail', 'skip'].map((key) => h('button', {
        key,
        type: 'button',
        className: `dsh-genui-inline-chip${filter === key ? ' is-primary' : ''}`,
        onClick: () => setFilter(key),
      }, key)))
      : null,
    cases.length
      ? h('ul', { className: 'dsh-genui-tests-list' }, cases.map((c, idx) => h('li', { key: idx },
        h('span', { className: `dsh-genui-badge dsh-genui-tone-${c.status === 'pass' ? 'success' : c.status === 'fail' ? 'error' : 'warn'}` }, c.status),
        h('span', { className: 'dsh-genui-test-name' }, c.name),
        c.duration ? h('span', { className: 'dsh-genui-stat-hint' }, c.duration) : null,
        c.error ? h('div', { className: 'dsh-genui-test-err' }, c.error) : null)))
      : null);
}

export function JsonRenderer({ block, ctx }) {
  const h = React.createElement;
  let formatted = '';
  try {
    formatted = JSON.stringify(block.data, null, 2);
  } catch {
    formatted = String(block.data);
  }
  return h('details', { className: 'dsh-genui-json', open: !block.collapsed },
    h('summary', null, ctx.interpolate(block.title || 'JSON 数据')),
    h('pre', null, h('code', null, formatted)));
}
