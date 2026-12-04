/**
 * «Трофеи персонажа»: блок в левой части Пантеона. Плитки: чаты, сообщения, самый длинный чат,
 * когда виделись, первая встреча, любимая маска. Ниже все восемь наград: полученные горят, у остальных кольцо
 * показывает, сколько пройдено. Первая встреча и маска требуют прочитать все чаты, поэтому считаются только
 * по кнопке. Раскопанное запоминается в настройках (settings.trophyDeep по аватару); кнопка возвращается,
 * только когда чаты с тех пор изменились. В чаты ничего не пишет. Групповые чаты не учитываются.
 * «Разобрать все» во вкладке раскапывает по очереди тех, у кого раскопок нет или они устарели.
 * Вкладка «Трофеи» внутри списка персонажей (ПК и телефон) берёт отсюда общую сводку: shared.trophies.board(узел).
 */
import { report } from '../core/guard.js';
import { ago } from './chatutil.js';
import { esc, stContext as ctx } from './kit.js';

const num = n => Number(n || 0).toLocaleString('ru-RU');
const time = value => new Date(value).getTime() || 0;
const day = value => new Date(value).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
const bare = file => String(file).replace(/\.jsonl$/, '');
/** Имя маски для плитки: длинное растягивает весь ряд, поэтому остаётся первое слово (полное имя в подсказке). */
const brief = name => {
  const full = String(name).trim();
  if (full.length <= 12) return full;
  const first = full.split(/\s+/)[0];
  return first.length <= 10 ? first : `${first.slice(0, 8)}…`;
};
/** Отпечаток чатов: сколько их, сколько в них сообщений и когда было последнее. */
const stamp = chats => [chats.length, chats.reduce((s, c) => s + (Number(c.chat_items) || 0), 0), Math.max(0, ...chats.map(c => time(c.last_mes)))].join(':');

export function startTrophies(doc, { settings, save, shared }) {
  const cache = new Map();   // аватар → { sig, chats, deep, busy, progress }
  const hosts = new Map();   // аватар → последний узел, куда выводить
  const character = avatar => ctx()?.characters?.find(c => c.avatar === avatar);
  const signature = c => `${c?.date_last_chat ?? ''}:${c?.chat_size ?? ''}`;
  /** Прошлые раскопки этого персонажа. create_date отсекает нового персонажа с тем же именем файла. */
  const remembered = avatar => {
    const saved = settings.trophyDeep?.[avatar];
    return saved && saved.created === String(character(avatar)?.create_date ?? '') ? saved : null;
  };
  const remember = (avatar, deep) => {
    try {
      if (!settings.trophyDeep || typeof settings.trophyDeep !== 'object') settings.trophyDeep = {};
      settings.trophyDeep[avatar] = deep;
      save();
    } catch (error) { report('трофеи: сохранить раскопки', error); }
  };

  /** Все награды: [название, значок, сколько есть (null: ещё не раскопано), сколько нужно, как назвать остаток]. */
  const medals = (chats, messages, longest, deep) => {
    const days = deep?.first ? Math.floor((Date.now() - deep.first) / 864e5) : deep ? 0 : null;
    return [
      ['Сто реплик', 'fa-feather', messages, 100, ['реплика', 'реплики', 'реплик']],
      ['Пять историй', 'fa-scroll', chats, 5, ['история', 'истории', 'историй']],
      ['Тысяча реплик', 'fa-comments', messages, 1000, ['реплика', 'реплики', 'реплик']],
      ['Целая эпопея', 'fa-crown', messages, 5000, ['реплика', 'реплики', 'реплик']],
      ['Двадцать историй', 'fa-layer-group', chats, 20, ['история', 'истории', 'историй']],
      ['Долгая дорога', 'fa-route', longest, 200, ['сообщение в одном чате', 'сообщения в одном чате', 'сообщений в одном чате']],
      ['Месяц знакомства', 'fa-moon', days, 30, ['день', 'дня', 'дней']],
      ['Год знакомства', 'fa-star', days, 365, ['день', 'дня', 'дней']],
    ].map(([name, icon, have, need, words]) => ({ name, icon, words, known: have !== null,
      done: have !== null && have >= need, left: need - (have ?? 0), part: have === null ? 0 : Math.min(1, have / need) }));
  };
  const word = (n, [one, few, many]) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);

  const icon = name => `<i class="fa-solid ${name}" aria-hidden="true"></i>`;
  const tile = ([sign, label, value, hint = '']) => `<div class="col-tro-tile"${hint ? ` title="${esc(hint)}"` : ''}>${icon(sign)}<b>${esc(value)}</b><small>${esc(label)}</small></div>`;
  const coin = m => {
    const state = m.done ? 'получена' : m.known ? `пройдено ${Math.floor(m.part * 100)}%` : 'сначала уточни подробности';
    return `<li class="col-tro-coin${m.done ? ' done' : ''}" title="${esc(`${m.name}: ${state}`)}">
      <span style="--p:${Math.floor(m.part * 100)}">${icon(m.icon)}</span><small>${esc(m.name)}</small></li>`;
  };
  const head = text => `<h4 class="col-tro-head"><span>${esc(text)}</span></h4>`;

  const paint = avatar => {
    const host = hosts.get(avatar);
    const entry = cache.get(avatar);
    if (!host?.isConnected || host.dataset.av !== avatar || !entry) return;
    if (!entry.chats) { host.innerHTML = `${head('Трофеи')}<p class="col-note">${esc(entry.error || 'читаю чаты…')}</p>`; return; }
    const { chats, deep } = entry;
    if (!chats.length) { host.innerHTML = `${head('Трофеи')}<p class="col-note">Вы ещё не разговаривали.</p>`; return; }
    const messages = chats.reduce((s, c) => s + (Number(c.chat_items) || 0), 0);
    const longest = Math.max(...chats.map(c => Number(c.chat_items) || 0));
    const last = Math.max(...chats.map(c => time(c.last_mes)));
    const unknown = deep ? '—' : '?';
    const dug = deep ? '' : 'Станет известно после «Уточнить подробности»';
    const tiles = [
      ['fa-book', 'Чатов', num(chats.length)],
      ['fa-comments', 'Сообщений', num(messages)],
      ['fa-route', 'Самый длинный', num(longest)],
      ['fa-clock', 'Виделись', last ? ago(last) || day(last) : '—'],
      ['fa-handshake', 'Первая встреча', deep?.first ? day(deep.first) : unknown, dug],
      ['fa-masks-theater', 'Маска', deep?.mask ? brief(deep.mask.name) : unknown, deep?.mask ? `${deep.mask.name}: реплик ${num(deep.mask.n)}` : dug],
    ];
    const all = medals(chats.length, messages, longest, deep);
    const stale = !!deep && deep.stamp !== stamp(chats);
    const again = !deep || stale || deep.failed > 0 || entry.busy;
    const next = all.filter(m => !m.done && m.known).sort((a, b) => b.part - a.part)[0];
    host.innerHTML = `${head('Трофеи')}
      <div class="col-tro-tiles">${tiles.map(tile).join('')}</div>
      ${deep?.failed ? `<p class="col-note">Не прочитано чатов: ${deep.failed}.</p>` : ''}
      ${stale ? '<p class="col-note">Чаты изменились, подробности стоит уточнить заново.</p>' : ''}
      ${again ? `<div class="col-btnrow col-center"><button type="button" class="col-btn col-mini" data-deep ${entry.busy ? 'disabled' : ''}>${entry.busy ? esc(entry.progress) : deep ? 'Уточнить заново' : 'Уточнить подробности'}</button></div>` : ''}
      ${head(`Награды ${all.filter(m => m.done).length} из ${all.length}`)}
      <ul class="col-tro-coins">${all.map(coin).join('')}</ul>
      <p class="col-tro-next">${next ? esc(`Ближайшая: «${next.name}», ещё ${num(next.left)} ${word(next.left, next.words)}.`)
        : all.every(m => m.done) ? 'Все награды собраны.' : ''}</p>`;
  };

  /** Список чатов персонажа: берётся из памяти, пока карточка не изменилась; одновременные просьбы ждут один запрос. */
  const ensure = avatar => {
    const ch = character(avatar);
    const sig = signature(ch);
    const known = cache.get(avatar);
    if (known?.sig === sig && !known.error) return known.ready;
    const entry = { sig, chats: null, deep: null, busy: false, progress: '', error: '', ready: null };
    cache.set(avatar, entry);
    entry.ready = (async () => {
      try {
        const index = ctx().characters.findIndex(c => c.avatar === avatar);
        const { getPastCharacterChats } = await import('/script.js');
        const chats = await getPastCharacterChats(index);
        // Таверна при отказе сервера отдаёт пустой список: не выдаём это за «не разговаривали»
        if (!chats.length && Number(ch?.chat_size) > 0) throw new Error('список чатов пуст, хотя у персонажа есть данные чатов');
        entry.chats = chats;
        entry.deep = remembered(avatar);
      } catch (error) { entry.error = 'Не удалось прочитать чаты.'; report('трофеи: список чатов', error); }
      return entry;
    })();
    return entry.ready;
  };

  const load = async avatar => {
    const ready = ensure(avatar);
    paint(avatar);
    const entry = await ready;
    if (cache.get(avatar) === entry) paint(avatar);
  };

  /* ───────── общая сводка: вкладка «Трофеи» в списке персонажей ───────── */
  let board = null;   // узел, куда выводить сводку
  let bulk = null;    // идёт «Разобрать все»: { at, total, name }
  let alive = true;
  /** Чаты есть, а раскопок нет, они неполные или с тех пор что-то изменилось. */
  const undug = entry => !!entry?.chats?.length && (!entry.deep || entry.deep.failed > 0 || entry.deep.stamp !== stamp(entry.chats));
  const talked = () => (ctx()?.characters ?? []).filter(c => Number(c.date_last_chat) > 0 || Number(c.chat_size) > 0);
  const face = avatar => { try { return ctx().getThumbnailUrl?.('avatar', avatar) ?? ''; } catch { return ''; } };

  const paintBoard = () => {
    if (!board?.isConnected) return;
    const people = talked();
    const rows = [];
    let waiting = 0, broken = 0;
    for (const ch of people) {
      const entry = cache.get(ch.avatar);
      if (entry?.error) { broken++; continue; }
      if (!entry?.chats) { waiting++; continue; }
      if (!entry.chats.length) continue;
      const messages = entry.chats.reduce((s, c) => s + (Number(c.chat_items) || 0), 0);
      const longest = Math.max(...entry.chats.map(c => Number(c.chat_items) || 0));
      const all = medals(entry.chats.length, messages, longest, entry.deep);
      rows.push({ ch, chats: entry.chats.length, messages, all, done: all.filter(m => m.done).length, dug: !!entry.deep });
    }
    rows.sort((a, b) => b.messages - a.messages || b.done - a.done);
    const sum = key => rows.reduce((s, r) => s + r[key], 0);
    const total = rows.length * 8, got = sum('done'), top = rows[0]?.messages || 1;
    const dug = rows.filter(r => r.dug).length;
    const todo = rows.filter(r => undug(cache.get(r.ch.avatar))).length;
    const digger = bulk || (!waiting && todo) ? `<div class="col-btnrow col-center"><button type="button" class="col-btn col-mini" data-digall ${bulk ? 'disabled' : ''}>${bulk ? 'Разбираю…' : 'Разобрать все'}</button></div>
      ${bulk ? `<p class="col-note">${esc(`${bulk.at} из ${bulk.total}: ${bulk.name}`)}</p>` : ''}` : '';
    const state = waiting ? `читаю чаты: ${people.length - waiting} из ${people.length}…` : '';
    const empty = !waiting && !rows.length ? (broken ? 'Не удалось прочитать чаты.' : 'Вы ещё ни с кем не разговаривали.') : '';
    const html = empty ? `<p class="col-note">${empty}</p>` : `<div class="col-tb-sum">
        <div class="col-tb-ring" style="--p:${total ? Math.round(got / total * 100) : 0}"><span><b>${got}</b><small>из ${total} наград</small></span></div>
        <dl>${[['Собеседников', rows.length], ['Чатов', sum('chats')], ['Сообщений', sum('messages')]].map(([k, v]) => `<div><dt>${k}</dt><i></i><dd>${num(v)}</dd></div>`).join('')}</dl></div>
      ${state ? `<p class="col-note">${state}</p>` : ''}
      ${broken && rows.length ? `<p class="col-note">Не прочитаны чаты персонажей: ${broken}.</p>` : ''}
      ${digger}
      ${head('Все собеседники')}
      <div class="col-tb-list">${rows.map(r => `<button type="button" class="col-tb-row" data-trow="${esc(r.ch.avatar)}">
        <span class="col-tb-face"><img src="${esc(face(r.ch.avatar))}" alt="" loading="lazy"></span>
        <span class="col-tb-name"><b>${esc(r.ch.name)}</b><small>чатов ${num(r.chats)} · сообщений ${num(r.messages)}</small><u><s style="width:${Math.max(1, Math.round(r.messages / top * 100))}%"></s></u></span>
        <span class="col-tb-medals">${r.all.map(m => `<i class="fa-solid ${m.icon}${m.done ? ' got' : ''}" title="${esc(`${m.name}: ${m.done ? 'получена' : m.known ? 'ещё нет' : 'сначала уточни подробности'}`)}"></i>`).join('')}</span>
        <em>${r.done} из 8</em></button>`).join('')}</div>
      ${rows.length ? `<p class="col-note">Награды за знакомство считаются там, где уточнены подробности: ${dug} из ${rows.length}.</p>` : ''}`;
    if (board.dataset.html !== html || !board.firstChild) { board.dataset.html = html; board.innerHTML = html; }
  };

  const fillBoard = async host => {
    board = host;
    const queue = talked().map(c => c.avatar);
    const pending = queue.map(avatar => { const e = cache.get(avatar); return e?.sig === signature(character(avatar)) && e.error ? null : avatar; }).filter(Boolean);
    paintBoard();
    // по три запроса разом: у большой коллекции не заваливаем сервер
    const worker = async () => { while (pending.length && board === host && host.isConnected) { await ensure(pending.shift()); paintBoard(); } };
    await Promise.all([worker(), worker(), worker()]);
    paintBoard();
  };

  const dig = async avatar => {
    const entry = cache.get(avatar);
    const ch = character(avatar);
    if (!entry?.chats || entry.busy || !ch) return true;
    let sound = true;
    entry.busy = true;
    const total = { first: 0, failed: 0, mask: null };
    const masks = new Map();
    try {
      const { timestampToMoment } = await import('/scripts/utils.js');
      for (const [i, chat] of entry.chats.entries()) {
        entry.progress = `читаю ${i + 1} из ${entry.chats.length}…`;
        paint(avatar);
        try {
          const res = await fetch('/api/chats/get', { method: 'POST', headers: ctx().getRequestHeaders(),
            body: JSON.stringify({ ch_name: ch.name, file_name: bare(chat.file_name), avatar_url: avatar }) });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const lines = await res.json();
          if (!Array.isArray(lines)) throw new Error('не список сообщений');
          for (const m of lines) {
            if (typeof m?.mes !== 'string') continue;   // первая строка файла: шапка чата
            const moment = m.send_date ? timestampToMoment(m.send_date) : null;
            const at = moment?.isValid?.() ? moment.valueOf() : 0;
            if (at && (!total.first || at < total.first)) total.first = at;
            if (!m.is_system && m.is_user && m.name) masks.set(m.name, (masks.get(m.name) ?? 0) + 1);
          }
        } catch (error) { total.failed++; report(`трофеи: чат ${chat.file_name}`, error); }
      }
      const best = [...masks].sort((a, b) => b[1] - a[1])[0];
      if (best) total.mask = { name: best[0], n: best[1] };
      entry.deep = { ...total, stamp: stamp(entry.chats), created: String(ch.create_date ?? '') };
      if (total.failed < entry.chats.length) remember(avatar, entry.deep);
    } catch (error) {
      sound = false;
      report('трофеи: подробности', error);
      globalThis.toastr?.error?.('Не удалось разобрать чаты. Подробности в консоли.', 'Колизей');
    }
    entry.busy = false;
    paint(avatar);
    paintBoard();
    return sound;
  };

  /** По одному персонажу за раз, чтобы не заваливать сервер. Закрытие вкладки работу не прерывает. */
  const digAll = async () => {
    if (bulk) return;
    const queue = talked().map(c => c.avatar).filter(avatar => undug(cache.get(avatar)));
    if (!queue.length) return;
    bulk = { at: 0, total: queue.length, name: '' };
    try {
      for (const [i, avatar] of queue.entries()) {
        if (!alive) break;
        bulk = { at: i + 1, total: queue.length, name: character(avatar)?.name ?? avatar };
        paintBoard();
        if (!await dig(avatar)) break;   // сломалось само чтение: не повторять ту же ошибку на каждом
      }
    } catch (error) { report('трофеи: разобрать все', error); }
    bulk = null;
    paintBoard();
  };

  const onClick = event => {
    if (event.target.closest?.('.col-tboard [data-digall]')) { digAll(); return; }
    const host = event.target.closest?.('.col-trophies');
    if (host && event.target.closest('[data-deep]')) dig(host.dataset.av);
  };
  doc.addEventListener('click', onClick);

  shared.trophies = {
    /** Общая сводка по всем персонажам в данный узел. */
    board(host) {
      if (!host) return;
      fillBoard(host).catch(error => report('трофеи: сводка', error));
    },
    /** Заполняет блок трофеев; вызывается Пантеоном после каждой перерисовки левой части. */
    fill(host, avatar) {
      if (!host) return;
      if (!avatar) { host.replaceChildren(); return; }
      host.dataset.av = avatar;
      hosts.set(avatar, host);
      load(avatar).catch(error => report('трофеи', error));
    },
  };
  return () => { alive = false; doc.removeEventListener('click', onClick); delete shared.trophies; };
}
