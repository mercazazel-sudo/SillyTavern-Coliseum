/** Всё общение с Таверной: данные и действия. Разметки здесь нет. */
export const TAG = '[Колизей]';

export const report = (where, error) => console.error(`${TAG} ${where}:`, error);

export const ctx = () => globalThis.SillyTavern.getContext();

/** Выполняет действие; ошибку пишет в консоль и показывает, а не глотает. */
export async function attempt(what, fn) {
  try { return await fn(); }
  catch (error) {
    report(what, error);
    globalThis.toastr?.error?.(`Не получилось: ${what}. ${error?.message ?? ''} Подробности в консоли.`);
    return undefined;
  }
}

export const chatIsOpen = () => {
  const c = ctx();
  return (c.characterId !== undefined && c.characterId !== null) || !!c.groupId;
};

export function thumb(type, id) {
  try { return id ? ctx().getThumbnailUrl(type, id) : ''; }
  catch (error) { report('миниатюра', error); return ''; }
}

export function personas() {
  const c = ctx();
  const settings = c.powerUserSettings;
  return Object.entries(settings.personas ?? {}).map(([id, name]) => {
    const data = settings.persona_descriptions?.[id];
    const note = data?.title || String(data?.description ?? '').replace(/\s+/g, ' ').trim();
    return { id, name: name || 'Без имени', note, active: name === c.name1 };
  });
}

export async function activePersonaId() {
  const { user_avatar } = await import('/scripts/personas.js');
  return user_avatar;
}

// вызовы идут по очереди: иначе второй запомнил бы уже выключенную настройку и так её и оставил
let wearing = Promise.resolve();
export function wearPersona(id, { keepChatLock = false } = {}) {
  const run = async () => {
    const { setUserAvatar } = await import('/scripts/personas.js');
    const settings = ctx().powerUserSettings;
    // плашку «Временная персона» Таверна показывает по общей настройке уведомлений: гасим только на время смены
    const was = { notify: settings.persona_show_notifications, lock: settings.persona_auto_lock };
    settings.persona_show_notifications = false;
    if (keepChatLock) settings.persona_auto_lock = false;   // служебное надевание не должно перезакреплять чат
    try { await setUserAvatar(id, { toastPersonaNameChange: false }); }
    finally { settings.persona_show_notifications = was.notify; settings.persona_auto_lock = was.lock; }
  };
  wearing = wearing.then(run, run);
  return wearing;
}

/** Все лорбуки с отметкой «включён для всех чатов». */
export async function lorebooks() {
  const { selected_world_info } = await import('/scripts/world-info.js');
  return ctx().getWorldInfoNames().map(name => ({ name, active: selected_world_info.includes(name) }));
}

/** Выбирает книгу в родном редакторе лорбуков (ящик открывает оболочка). */
export function selectLorebook(name) {
  const index = ctx().getWorldInfoNames().indexOf(name);
  if (index < 0) throw new Error(`лорбук ${name} не найден`);
  globalThis.jQuery('#world_editor_select').val(String(index)).trigger('change');
}

/** Импорт лорбука функцией Таверны (о перезаписи она спросит сама). Возвращает имена новых книг. */
export async function importLorebook(file) {
  const before = new Set(ctx().getWorldInfoNames());
  const { importWorldInfo } = await import('/scripts/world-info.js');
  await importWorldInfo(file);
  return ctx().getWorldInfoNames().filter(name => !before.has(name));
}

/** Картинки из галереи фонов Таверны (имена файлов). */
export async function tavernBackgrounds() {
  const res = await fetch('/api/backgrounds/all', { method: 'POST', headers: ctx().getRequestHeaders(), body: '{}' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { images } = await res.json();
  return images.map(image => image.filename);
}

export async function recentChats() {
  const c = ctx();
  const res = await fetch('/api/chats/recent', { method: 'POST', headers: c.getRequestHeaders(), body: JSON.stringify({ max: 30 }) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const list = await res.json();
  const names = new Map(c.characters.map(ch => [ch.avatar, ch.name]));
  const seen = new Set();
  // по одному, самому свежему, чату на персонажа
  return (Array.isArray(list) ? list : []).filter(chat => {
    if (!chat.avatar || !chat.file_name || !names.has(chat.avatar) || seen.has(chat.avatar)) return false;
    seen.add(chat.avatar);
    return true;
  }).map(chat => ({ avatar: chat.avatar, file: chat.file_name, name: names.get(chat.avatar), last: chat.mes ?? '' }));
}

export const generating = () => !!document.body.dataset.generating;
let deleting = false;   // пока удаляется чат, никуда не переключаемся: иначе удалённое могло бы записаться в соседний файл
const ensureIdle = () => {
  if (deleting) throw new Error('Удаляю чат, подожди.');
  if (generating()) throw new Error('Идёт генерация: дождись ответа или останови её.');
};

// Таверна при отказе переключить персонажа молчит, а следующие действия ушли бы в чужой чат: проверяем сами
async function selectByAvatar(avatar) {
  ensureIdle();
  const id = ctx().characters.findIndex(ch => ch.avatar === avatar);
  if (id < 0) throw new Error(`персонаж ${avatar} не найден`);
  await ctx().selectCharacterById(id, { switchMenu: false });
  const now = ctx();
  if (now.groupId || now.characters[now.characterId]?.avatar !== avatar) throw new Error('Таверна не переключила персонажа, попробуй ещё раз.');
}

/**
 * Родная форма открытого персонажа держит старые значения и записала бы их обратно: перечитываем её.
 * selectCharacterById тут не годится: в группе он открыл бы личный чат, а во время сохранения молча ничего не сделал бы.
 */
export async function refreshNativeForm(index) {
  if (String(ctx().characterId) !== String(index)) return;
  const { select_selected_character } = await import('/script.js');
  select_selected_character(index, { switchMenu: false });
}

export async function openChat(avatar, file) {
  await selectByAvatar(avatar);
  const name = String(file).replace(/\.jsonl$/, '');
  if (ctx().getCurrentChatId() !== name) await ctx().openCharacterChat(name);
}

const bareName = file => String(file).replace(/\.jsonl$/, '');
/** Имена чатов персонажа с сервера, свежие первыми. При отказе бросает: пустой список тут означал бы «всё удалено». */
async function chatNames(avatar) {
  const res = await fetch('/api/characters/chats', { method: 'POST', headers: ctx().getRequestHeaders(), body: JSON.stringify({ avatar_url: avatar }) });
  const data = res.ok ? await res.json() : null;
  if (!data || data.error) throw new Error('не удалось прочитать список чатов.');
  return Object.values(data)
    .sort((a, b) => (new Date(b.last_mes).getTime() || 0) - (new Date(a.last_mes).getTime() || 0))
    .map(chat => bareName(chat.file_name));
}

/**
 * Удаляет один чат персонажа родной функцией Таверны. Если удаляется открытый сейчас чат, сначала уходим на другой
 * (или на новый): иначе он остался бы на экране и мог записаться обратно.
 */
export async function deleteChat(avatar, file) {
  ensureIdle();
  const name = bareName(file);
  const index = ctx().characters.findIndex(ch => ch.avatar === avatar);
  if (index < 0) throw new Error('персонаж не найден');
  const isOpen = () => String(ctx().characterId) === String(index) && ctx().getCurrentChatId() === name;
  deleting = true;
  try {
    const names = await chatNames(avatar);   // список берём свежий: чаты могли поменять с другого устройства
    if (!names.includes(name)) return;
    if (isOpen()) {
      const other = names.find(item => item !== name);
      if (other) await ctx().openCharacterChat(other);
      else await (await import('/script.js')).doNewChat();
    }
    if (isOpen()) throw new Error('Таверна не переключилась с этого чата, удалять не стал.');
    const { deleteCharacterChatByName } = await import('/script.js');
    await deleteCharacterChatByName(index, name);
    // при отказе сервера Таверна молчит: проверяем, что файла больше нет
    if ((await chatNames(avatar)).includes(name)) throw new Error('Таверна не удалила чат.');
  } finally {
    deleting = false;
  }
}

/** Скачивает файл чата тем же маршрутом, что и родное окно: jsonl можно загрузить обратно, txt только читать. */
export async function exportChat(avatar, file, format) {
  const name = bareName(file);
  if (ctx().getCurrentChatId() === name) await ctx().saveChat();
  const res = await fetch('/api/chats/export', { method: 'POST', headers: ctx().getRequestHeaders(),
    body: JSON.stringify({ is_group: false, avatar_url: avatar, file: `${name}.jsonl`, exportfilename: `${name}.${format}`, format }) });
  if (!res.ok) throw new Error(`сервер не отдал чат (HTTP ${res.status}).`);
  const { result } = await res.json();
  const { download } = await import('/scripts/utils.js');
  download(result, `${name}.${format}`, format === 'txt' ? 'text/plain' : 'application/octet-stream');
}

/** Загружает файлы чатов персонажу. Формат разбирает сервер Таверны. Возвращает, сколько чатов прибавилось и какие файлы не приняты. */
export async function importChats(avatar, files) {
  const character = ctx().characters.find(ch => ch.avatar === avatar);
  if (!character) throw new Error('персонаж не найден');
  // сервер не кладёт чат, пока у персонажа нет папки чатов; её создаёт запрос на чтение чата
  const ready = await fetch('/api/chats/get', { method: 'POST', headers: ctx().getRequestHeaders(),
    body: JSON.stringify({ ch_name: character.name, file_name: '', avatar_url: avatar }) });
  if (!ready.ok) throw new Error(`сервер не готов принять чат (HTTP ${ready.status}).`);
  let added = 0;
  const refused = [];
  for (const file of files) {
    const format = file.name.split('.').pop().toLowerCase();
    if (!['json', 'jsonl'].includes(format)) { refused.push(file.name); continue; }
    const body = new FormData();
    body.set('avatar', file);
    body.set('file_type', format);
    body.set('avatar_url', avatar);
    body.set('character_name', character.name);
    body.set('user_name', ctx().name1);
    const res = await fetch('/api/chats/import', { method: 'POST', headers: ctx().getRequestHeaders({ omitContentType: true }), body });
    const data = res.ok ? await res.json() : null;   // чужой формат сервер отклоняет ответом 200 с error
    if (data?.fileNames?.length) added += data.fileNames.length;
    else refused.push(file.name);
  }
  return { added, refused };
}

/** Скачивает карточку персонажа тем же маршрутом, что и родная кнопка. */
export async function exportCharacter(avatar, format) {
  const res = await fetch('/api/characters/export', { method: 'POST', headers: ctx().getRequestHeaders(), body: JSON.stringify({ format, avatar_url: avatar }) });
  if (!res.ok) throw new Error(`сервер не отдал карточку (HTTP ${res.status}).`);
  const { download } = await import('/scripts/utils.js');
  download(await res.blob(), avatar.replace(/\.png$/, `.${format}`), format === 'json' ? 'application/json' : 'image/png');
}

/** Импорт карточек родным разбором Таверны: форматы, теги и замены она решает сама. Возвращает, сколько прибавилось. */
export async function importCharacters(files) {
  ensureIdle();
  const before = ctx().characters.length;
  const { processDroppedFiles } = await import('/script.js');
  // Таверна отбирает файлы по типу, а телефон часто отдаёт пустой или общий: ставим тип по расширению
  const TYPES = { png: 'image/png', json: 'application/json', yaml: 'text/yaml', yml: 'text/yaml' };
  await processDroppedFiles(files.map(file => {
    const type = TYPES[file.name.split('.').pop().toLowerCase()];
    return type && file.type !== type ? new File([file], file.name, { type }) : file;
  }));
  return ctx().characters.length - before;
}

export async function openCharacter(avatar, { fresh = false } = {}) {
  await selectByAvatar(avatar);
  if (fresh) {
    const { doNewChat } = await import('/script.js');
    await doNewChat();
  }
}

export const isFavorite = ch => ch?.fav === true || ch?.fav === 'true' || ch?.data?.extensions?.fav === true;
/** Отметка пишется в карточку туда же, куда её кладёт родной редактор: в корень и в extensions. */
export async function setFavorite(avatar, on) {
  const index = () => ctx().characters.findIndex(ch => ch.avatar === avatar);
  if (index() < 0) throw new Error('персонаж не найден');
  const res = await fetch('/api/characters/merge-attributes', { method: 'POST', headers: ctx().getRequestHeaders(), body: JSON.stringify({ avatar, fav: String(on), data: { extensions: { fav: on } } }) });
  if (!res.ok) throw new Error(`сервер не сохранил отметку (HTTP ${res.status}).`);
  const { getOneCharacter, printCharactersDebounced } = await import('/script.js');
  await getOneCharacter(avatar);
  printCharactersDebounced?.();   // родной список и быстрые избранные тоже должны увидеть отметку
  if (isFavorite(ctx().characters[index()]) !== on) throw new Error('карточка не перечиталась после записи.');
  // иначе следующее сохранение из родной формы вернуло бы старую отметку
  await refreshNativeForm(index());
}
