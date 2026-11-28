import { parseCard, validateCard } from './dsl.js';

export function extractClosedGuiFences(text) {
  const fences = [];
  const lines = String(text || '').split(/\r?\n/);
  let open = null;
  let body = [];

  for (const line of lines) {
    if (!open) {
      const match = line.match(/^ {0,3}(`{3,}|~{3,})[ \t]*gui[ \t]*$/);
      if (match) {
        open = { marker: match[1][0], length: match[1].length };
        body = [];
      }
      continue;
    }

    const trimmed = line.replace(/^ {0,3}/, '');
    const closing = trimmed.match(/^(`+|~+)[ \t]*$/);
    if (closing && closing[1][0] === open.marker && closing[1].length >= open.length) {
      fences.push(body.join('\n'));
      open = null;
      body = [];
    } else {
      body.push(line);
    }
  }

  return fences;
}

function textOf(message) {
  return (message?.content || [])
    .filter((block) => block?.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n');
}

export function planTurnRepair(snapshot, turn, config = {}) {
  if (snapshot?.session?.origin === 'subagent') return null;
  const events = snapshot?.events || [];
  let active = false;
  const userMessages = [];
  const assistantMessages = [];

  for (const event of events) {
    if (event.type === 'turn/start') {
      if (event.data.turn === turn) active = true;
      continue;
    }
    if (event.type === 'turn/end' && event.data.turn === turn) return null;
    if (!active) continue;
    if (event.type === 'user/message') userMessages.push(event.data);
    if (event.type === 'assistant/message' && event.data.turn === turn) assistantMessages.push(event.data.message);
  }

  if (!active || userMessages.some((message) => message.source?.kind === 'genui-repair')) return null;
  const originals = userMessages.filter((message) => message.source?.kind === 'user');
  if (!originals.length) return null;

  const invalid = [];
  for (const message of assistantMessages) {
    const fences = extractClosedGuiFences(textOf(message));
    fences.forEach((code, index) => {
      const parsed = parseCard(code);
      const result = parsed.ok ? validateCard(parsed.card, config) : parsed;
      if (!result.ok) invalid.push({ fence: index + 1, errors: result.errors || [] });
    });
  }
  if (!invalid.length) return null;

  const cardCount = invalid.length;
  const details = invalid.flatMap((entry) => entry.errors.map((error) =>
    `- fence ${entry.fence} ${error.path || '$'}: ${error.message}`));
  const prompt = [
    `[genui] 你的回复里有 ${cardCount} 张卡片无法渲染:`,
    ...details,
    '请只重发修正后的 ```gui 围栏（建议使用多行缩进 JSON，字符串内中文引号用「」避免未转义双引号），不要重复其它内容。',
  ].join('\n');

  return { userMessages: originals, cardCount, invalid, prompt };
}

export function createRepairLedger(limit = 1000) {
  const seen = new Set();

  const keyOf = (sessionId, messageId) => `${String(sessionId)}::${String(messageId)}`;
  return {
    has(sessionId, messages) {
      return messages.every((message) => seen.has(keyOf(sessionId, message.id)));
    },
    mark(sessionId, messages) {
      for (const message of messages) {
        const key = keyOf(sessionId, message.id);
        seen.delete(key);
        seen.add(key);
      }
      while (seen.size > limit) seen.delete(seen.values().next().value);
    },
    clearSession(sessionId) {
      const prefix = `${String(sessionId)}::`;
      for (const key of seen) if (key.startsWith(prefix)) seen.delete(key);
    },
  };
}
