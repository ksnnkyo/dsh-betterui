function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function TimerRenderer({ block, ctx }) {
  const h = React.createElement;
  const mode = block.mode || 'countdown';
  const initial = mode === 'countdown' ? (block.seconds ?? 300) : 0;
  const [seconds, setSeconds] = React.useState(initial);
  const [running, setRunning] = React.useState(false);

  React.useEffect?.(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      setSeconds((current) => {
        if (mode === 'countdown') {
          if (current <= 1) {
            setRunning(false);
            return 0;
          }
          return current - 1;
        }
        return current + 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, mode]);

  return h('div', { className: 'dsh-genui-timer' },
    h('div', { className: 'dsh-genui-timer-info' },
      h('span', { className: 'dsh-genui-stat-hint' }, ctx.interpolate(block.label || (mode === 'countdown' ? '倒计时' : '秒表'))),
      h('strong', { className: 'dsh-genui-timer-clock' }, formatClock(seconds))),
    h('div', { className: 'dsh-genui-timer-controls' },
      h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', onClick: () => setRunning((v) => !v) }, running ? '暂停' : '开始'),
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', onClick: () => { setRunning(false); setSeconds(initial); } }, '重置')));
}

export function QuizRenderer({ block, ctx }) {
  const h = React.createElement;
  const [answers, setAnswers] = ctx.useCardState('quiz', {});
  const total = block.questions.length;
  const answered = Object.keys(answers).length;
  const correct = block.questions.filter((q, idx) => answers[idx] === q.answer).length;
  return h('div', { className: 'dsh-genui-quiz' },
    h('div', { className: 'dsh-genui-quiz-head' },
      h('strong', null, ctx.interpolate(block.title || '知识自测')),
      h('span', { className: 'dsh-genui-badge dsh-genui-tone-info' }, `得分 ${correct} / ${total}（已答 ${answered}）`)),
    block.questions.map((q, qIdx) => {
      const picked = answers[qIdx];
      const hasPicked = picked !== undefined;
      return h('div', { key: qIdx, className: 'dsh-genui-quiz-q' },
        h('div', { className: 'dsh-genui-quiz-prompt' }, `${qIdx + 1}. ${ctx.interpolate(q.question)}`),
        h('div', { className: 'dsh-genui-quiz-options' }, q.options.map((opt, oIdx) => {
          let cls = 'dsh-genui-quiz-opt';
          if (hasPicked && oIdx === q.answer) cls += ' is-correct';
          else if (hasPicked && oIdx === picked && oIdx !== q.answer) cls += ' is-wrong';
          return h('button', {
            key: oIdx,
            type: 'button',
            className: cls,
            onClick: () => setAnswers((cur) => ({ ...cur, [qIdx]: oIdx })),
          }, opt);
        })),
        hasPicked && q.explanation
          ? h('div', { className: 'dsh-genui-quiz-exp' }, ctx.interpolate(q.explanation))
          : null);
    }));
}

export function FlashcardsRenderer({ block, ctx }) {
  const h = React.createElement;
  const [index, setIndex] = ctx.useCardState('flashcard-idx', 0);
  const [flipped, setFlipped] = React.useState(false);
  const total = block.items.length;
  const safe = index >= 0 && index < total ? index : 0;
  const card = block.items[safe];
  const step = (next) => {
    setIndex(next);
    setFlipped(false);
  };
  return h('div', { className: 'dsh-genui-flashcard-wrap' },
    h('button', {
      type: 'button',
      className: `dsh-genui-flashcard${flipped ? ' is-flipped' : ''}`,
      onClick: () => setFlipped((v) => !v),
    },
    h('div', { className: 'dsh-genui-flashcard-meta' },
      h('span', { className: 'dsh-genui-badge dsh-genui-tone-info' }, flipped ? '答案' : '问题'),
      card.tag ? h('span', { className: 'dsh-genui-badge dsh-genui-tone-neutral' }, card.tag) : null),
    h('div', { className: 'dsh-genui-flashcard-body' }, ctx.interpolate(flipped ? card.back : card.front)),
    h('div', { className: 'dsh-genui-stat-hint' }, '点击翻转卡片')),
    h('div', { className: 'dsh-genui-carousel-controls' },
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: safe <= 0, onClick: () => step(safe - 1) }, '上一张'),
      h('span', { className: 'dsh-genui-carousel-index' }, `${safe + 1} / ${total}`),
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: safe >= total - 1, onClick: () => step(safe + 1) }, '下一张')));
}

export function WalkthroughRenderer({ block, ctx }) {
  const h = React.createElement;
  const [stepIndex, setStepIndex] = ctx.useCardState('walkthrough', 0);
  const total = block.steps.length;
  const safe = stepIndex >= 0 && stepIndex < total ? stepIndex : 0;
  const current = block.steps[safe];
  return h('div', { className: 'dsh-genui-walkthrough' },
    h('div', { className: 'dsh-genui-carousel-bar' },
      h('strong', null, ctx.interpolate(block.title || '分步引导')),
      h('span', { className: 'dsh-genui-badge dsh-genui-tone-info' }, `步骤 ${safe + 1} / ${total}`)),
    h('div', { className: 'dsh-genui-walkthrough-body' },
      h('h4', null, ctx.interpolate(current.title)),
      h('p', null, ctx.interpolate(current.body)),
      current.code ? h('pre', { className: 'dsh-genui-walkthrough-code' }, h('code', null, current.code)) : null),
    h('div', { className: 'dsh-genui-carousel-controls' },
      h('button', { type: 'button', className: 'dsh-genui-inline-chip', disabled: safe <= 0, onClick: () => setStepIndex(safe - 1) }, '上一步'),
      h('button', { type: 'button', className: 'dsh-genui-inline-chip is-primary', disabled: safe >= total - 1, onClick: () => setStepIndex(safe + 1) }, '下一步')));
}
