/**
 * «Весы» (эксперимент): из чего собран последний запрос и что съело контекст.
 *  - Chat Completion: снимок счётчиков менеджера промптов в момент отправки (по каждому блоку пресета).
 *  - Остальные API и чат после перезагрузки: запись Таверны о промптах (itemizedPrompts), части пересчитываются токенайзером.
 * Общий счётчик oaiTotalTokens из этой записи не используется: итог складывается из частей.
 */
import { report } from '../core/guard.js';
import { debounce, esc } from './kit.js';

/** Группы в порядке показа: id, подпись, цвет из палитры. */
const GROUPS = [
  { id: 'history', title: 'История чата', color: 'var(--col-accent)' },
  { id: 'char', title: 'Персонаж', color: 'var(--col-gold)' },
  { id: 'lore', title: 'Лорбуки', color: 'var(--col-gold2)' },
  { id: 'persona', title: 'Маска', color: 'var(--col-ink2)' },
  { id: 'examples', title: 'Примеры диалога', color: 'color-mix(in srgb, var(--col-accent) 50%, var(--col-gold))' },
  { id: 'preset', title: 'Пресет', color: 'var(--col-faint)' },
  { id: 'other', title: 'Прочее', color: 'var(--col-line)' },
];
/** Известные блоки Chat Completion: идентификатор → [группа, подпись]. */
const KNOWN = {
  chatHistory: ['history', 'Сообщения (вместе со вставками на глубине)'],
  charDescription: ['char', 'Описание'],
  charPersonality: ['char', 'Характер'],
  scenario: ['char', 'Сценарий'],
  worldInfoBefore: ['lore', 'До описания персонажа'],
  worldInfoAfter: ['lore', 'После описания персонажа'],
  personaDescription: ['persona', 'Описание маски'],
  dialogueExamples: ['examples', 'Примеры'],
  main: ['preset', 'Основной промпт'],
  nsfw: ['preset', 'Вспомогательный промпт'],
  jailbreak: ['preset', 'Инструкции после истории'],
  enhanceDefinitions: ['preset', 'Уточнение описаний'],
};

export async function startScales(doc, { settings, shared }) {
  const win = shared.windows?.get('scales');
  if (!win) { report('весы', new Error('нет окна')); return () => {}; }
  const view = doc.defaultView;
  const undo = [];
  const ctx = () => globalThis.SillyTavern.getContext();
  const enabled = () => !!settings.experiments?.scales;
  let openai, itemized;
  try {
    openai = await import('/scripts/openai.js');
    itemized = await import('/scripts/itemized-prompts.js');
  } catch (error) { report('весы: модули Таверны', error); return () => {}; }

  let live = null;        // снимок последней отправки в этой сессии
  let genType = '';

  const count = async text => {
    if (!text) return 0;
    try { return Number(await ctx().getTokenCountAsync(String(text))) || 0; } catch (error) { report('весы: токены', error); return 0; }
  };
  const budgetOpenAI = () => {
    const s = openai.oai_settings ?? {};
    return Math.max(0, (Number(s.openai_max_context) || 0) - (Number(s.openai_max_tokens) || 0));
  };

  const snapshot = () => {
    const manager = openai.promptManager;
    const counts = manager?.tokenHandler?.getCounts?.() ?? {};
    const parts = Object.entries(counts)
      .map(([id, n]) => {
        const known = KNOWN[id];
        const own = manager?.getPromptById?.(id)?.name;
        return { group: known?.[0] ?? (own ? 'preset' : 'other'), title: known?.[1] ?? own ?? id, tokens: Number(n) || 0 };
      })
      .filter(p => p.tokens > 0);
    return parts.length ? { parts, budget: budgetOpenAI(), at: Date.now(), source: 'live' } : null;
  };

  /** Запасной путь: последняя запись Таверны о промптах открытого чата (переживает перезагрузку). */
  const fromRecord = async () => {
    const record = [...(itemized.itemizedPrompts ?? [])].sort((a, b) => Number(b.mesId) - Number(a.mesId))[0];
    if (!record) return null;
    const isChat = record.main_api === 'openai';
    const spec = [
      ['char', 'Описание', record.charDescription], ['char', 'Характер', record.charPersonality], ['char', 'Сценарий', record.scenarioText],
      ['persona', 'Описание маски', record.userPersona], ['lore', 'Сработавшие записи', record.worldInfoString],
    ];
    if (!isChat) spec.push(['examples', 'Примеры', record.examplesString], ['history', 'Сообщения (вместе со вставками)', record.mesSendString], ['preset', 'Системный промпт', record.instruction]);
    const parts = [];
    for (const [group, title, text] of spec) parts.push({ group, title, tokens: await count(text) });
    let budget = Number(record.this_max_context) || 0;
    if (isChat) {
      const add = (group, title, n) => parts.push({ group, title, tokens: Number(n) || 0 });
      add('history', 'Сообщения (вместе со вставками на глубине)', record.oaiConversationTokens);
      add('examples', 'Примеры', record.oaiExamplesTokens);
      add('preset', 'Основной промпт', record.oaiMainTokens);
      add('preset', 'Вспомогательный промпт', record.oaiNsfwTokens);
      add('preset', 'Инструкции после истории', record.oaiJailbreakTokens);
      budget = budgetOpenAI();
    } else {
      const total = await count(record.finalPrompt);
      const sum = parts.reduce((s, p) => s + p.tokens, 0);
      if (total > sum) parts.push({ group: 'other', title: 'Разметка и остальные вставки', tokens: total - sum });
    }
    const shown = parts.filter(p => p.tokens > 0);
    return shown.length ? { parts: shown, budget, at: 0, source: 'record' } : null;
  };

  const num = n => n.toLocaleString('ru-RU');
  let ticket = 0;
  const render = async () => {
    const mine = ++ticket;
    try {
      const data = live ?? await fromRecord();
      if (mine !== ticket) return;
      if (!data) {
        win.body.innerHTML = '<div class="col-trace"><h3>Весы</h3><p class="col-empty">Взвешивать пока нечего. Отправь сообщение или сгенерируй ответ.</p></div>';
        return;
      }
      const total = data.parts.reduce((s, p) => s + p.tokens, 0);
      const groups = GROUPS.map(g => {
        const parts = data.parts.filter(p => p.group === g.id).sort((a, b) => b.tokens - a.tokens);
        return { ...g, parts, tokens: parts.reduce((s, p) => s + p.tokens, 0) };
      }).filter(g => g.tokens > 0).sort((a, b) => b.tokens - a.tokens);
      const scale = Math.max(data.budget, total) || 1;
      const share = n => `${Math.round((n / (total || 1)) * 100)}%`;
      const note = data.source === 'live'
        ? `Отправлено в ${new Date(data.at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}.`
        : 'По сохранённой записи Таверны о последнем ответе: цифры приблизительные.';
      win.body.innerHTML = `<div class="col-trace col-scales">
        <h3>Весы</h3>
        <p class="col-note">${esc(note)}</p>
        <div class="col-sc-total"><b>${num(total)}</b><span>токенов${data.budget ? ` из ${num(data.budget)} · занято ${Math.round((total / data.budget) * 100)}%` : ''}</span></div>
        <div class="col-sc-bar">${groups.map(g => `<i style="width:${(g.tokens / scale) * 100}%;background:${g.color}" title="${esc(g.title)}: ${num(g.tokens)}"></i>`).join('')}</div>
        ${groups.map(g => `<div class="col-tr-book"><div class="col-tr-head"><i class="col-sc-dot" style="background:${g.color}"></i><b>${esc(g.title)}</b><small>${num(g.tokens)} · ${share(g.tokens)}</small></div>
          ${g.parts.map(p => `<div class="col-sc-row"><span>${esc(p.title)}</span><small>${num(p.tokens)}</small></div>`).join('')}</div>`).join('')}
        ${shared.loreTrace ? '<button type="button" class="col-btn" data-lore>Какие записи лорбуков сработали</button>' : ''}</div>`;
    } catch (error) {
      report('весы: отрисовка', error);
      win.body.innerHTML = '<div class="col-trace"><h3>Весы</h3><p class="col-empty">Не получилось взвесить. Подробности в консоли.</p></div>';
    }
  };
  win.body.addEventListener('click', event => { if (event.target.closest('[data-lore]')) shared.loreTrace?.openTrace(); });

  const open = () => { if (!enabled()) return; win.open(); render(); };

  /* ───────── события ───────── */
  const types = ctx().eventTypes ?? {};
  const listen = (name, fn) => {
    const type = types[name];
    if (!type || !ctx().eventSource?.on) { report('весы', new Error(`нет события ${name}`)); return; }
    ctx().eventSource.on(type, fn);
    undo.push(() => ctx().eventSource.removeListener?.(type, fn));
  };
  const later = debounce(() => { if (win.isOpen) render(); }, 600);
  listen('GENERATION_STARTED', type => { genType = String(type ?? ''); });
  listen('CHAT_COMPLETION_PROMPT_READY', data => {
    // пробные сборки и тихие запросы расширений не считаются «последним запросом»
    if (!enabled() || data?.dryRun || genType === 'quiet') return;
    try { live = snapshot() ?? live; later(); } catch (error) { report('весы: снимок', error); }
  });
  listen('MESSAGE_RECEIVED', later);
  listen('CHAT_CHANGED', () => { live = null; later(); });

  /* ───────── пункт меню у поля ввода ───────── */
  let item = null;
  const sync = () => {
    const menu = doc.querySelector('#options .options-content');
    if (enabled() && !item && menu) {
      item = doc.createElement('a');
      item.id = 'col-opt-scales';
      item.innerHTML = '<i class="fa-lg fa-solid fa-scale-balanced"></i><span>Весы: что в запросе</span>';
      item.addEventListener('click', () => {
        open();
        const options = doc.getElementById('options');
        const $ = view.jQuery ?? globalThis.jQuery;
        const button = doc.getElementById('options_button');
        if ($ && button && options && view.getComputedStyle(options).display !== 'none') $(button).trigger('click');
      });
      menu.append(item);
    } else if (!enabled()) {
      item?.remove(); item = null; live = null;
      if (win.isOpen) win.close();
    }
  };
  shared.bus.addEventListener('experiments', sync);
  undo.push(() => { shared.bus.removeEventListener('experiments', sync); item?.remove(); });
  const onWindows = () => { if (win.isOpen) later(); };
  shared.bus.addEventListener('windows', onWindows);
  undo.push(() => shared.bus.removeEventListener('windows', onWindows));

  shared.scales = { open };
  undo.push(() => { delete shared.scales; });
  sync();
  return () => { for (const fn of undo.reverse()) { try { fn(); } catch (error) { report('откат весов', error); } } };
}
