/** Телефон: чтение данных Таверны и действия с чатами и персонами. Разметки здесь нет. */
import { openChatByFile, selectByAvatar } from '../ui/chatutil.js';
import { stContext } from '../ui/kit.js';

const MAX_CARDS = 30;

export const ctx = () => stContext() ?? {};

export const chatIsOpen = () => {
  const c = ctx();
  return (c.characterId !== undefined && c.characterId !== null) || !!c.groupId;
};

export function thumb(type, id) {
  try { return id ? ctx().getThumbnailUrl(type, id) : ''; }
  catch (error) { console.error('[Колизей] миниатюра:', error); return ''; }
}

export function personas() {
  const c = ctx();
  const settings = c.powerUserSettings ?? {};
  return Object.entries(settings.personas ?? {})
    .map(([id, name]) => ({ id, name: name || 'Без имени', active: name === c.name1 }));
}

export async function activePersonaId() {
  const { user_avatar } = await import('/scripts/personas.js');
  return user_avatar;
}

export async function wearPersona(id) {
  const { setUserAvatar } = await import('/scripts/personas.js');
  await setUserAvatar(id);
}

/** По одному, самому свежему, чату на персонажа; чаты из архива пропускаются. */
export async function recentChats(isArchived) {
  const c = ctx();
  const res = await fetch('/api/chats/recent', { method: 'POST', headers: c.getRequestHeaders(), body: JSON.stringify({ max: 100 }) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const list = await res.json();
  const names = new Map(c.characters.map(ch => [ch.avatar, ch.name]));
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter(chat => {
    if (!chat.avatar || !chat.file_name || !(Number(chat.chat_items) > 0) || !names.has(chat.avatar)) return false;
    if (seen.has(chat.avatar) || isArchived(chat.avatar, chat.file_name)) return false;
    seen.add(chat.avatar);
    return true;
  }).slice(0, MAX_CARDS).map(chat => ({ avatar: chat.avatar, file: chat.file_name, name: names.get(chat.avatar), last: chat.last_mes, items: chat.chat_items, mes: chat.mes ?? '' }));
}

const ensureIdle = () => {
  if (document.body.dataset.generating) throw new Error('Идёт генерация: дождись ответа или останови её.');
};

export async function openChat(avatar, file) {
  ensureIdle();
  await openChatByFile(avatar, file);
}

export async function newChat(avatar) {
  ensureIdle();
  await selectByAvatar(avatar);
  const { doNewChat } = await import('/script.js');
  await doNewChat();
}

export async function temporaryChat() {
  ensureIdle();
  const { newAssistantChat } = await import('/script.js');
  await newAssistantChat({ temporary: true });
}

// ───────── «Под рукой»: тогглы пресета и кнопки расширений, выбранные на компьютере или здесь ─────────
export const presetName = () => document.querySelector('#settings_preset_openai option:checked')?.textContent?.trim() ?? '';

export function prompts() {
  if (ctx().mainApi !== 'openai') return [];
  return [...document.querySelectorAll('#completion_prompt_manager_list li.completion_prompt_manager_prompt')].map(row => {
    const toggle = row.querySelector('.prompt-manager-toggle-action');
    return {
      id: row.dataset.pmIdentifier ?? '', toggle, enabled: !!toggle?.classList.contains('fa-toggle-on'),
      name: row.querySelector('.completion_prompt_manager_prompt_name')?.textContent?.trim().replace(/\s+/g, ' ') ?? '',
    };
  }).filter(p => p.id && p.toggle);
}

// родные кнопки верхней панели; всё прочее там добавили расширения (на телефоне панель скрыта, поэтому они живут в «Под рукой»)
const NATIVE_TOP = new Set(['ai-config-button', 'sys-settings-button', 'advanced-formatting-button', 'WI-SP-button', 'user-settings-button', 'backgrounds-button', 'extensions-settings-button', 'persona-management-button', 'rightNavHolder']);

export function topButtons() {
  return [...(document.getElementById('top-settings-holder')?.children ?? [])]
    .filter(el => el.id && !NATIVE_TOP.has(el.id) && !el.id.startsWith('col-') && el.querySelector('.drawer-icon, .drawer-toggle'))
    .map(el => ({
      id: el.id,
      toggle: el.querySelector('.drawer-toggle') ?? el.querySelector('.drawer-icon'),
      title: (el.querySelector('.drawer-icon')?.getAttribute('title') ?? el.getAttribute('title') ?? '').trim() || el.id.replace(/-/g, ' '),
    }));
}

/** Название промпта без значков в начале. */
export const plainName = name => String(name ?? '').replace(/^[^\p{L}\p{N}]+/u, '').trim() || String(name ?? '').trim();
