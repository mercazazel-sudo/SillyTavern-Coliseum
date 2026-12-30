/** Колизей: точка входа. Каждый модуль стартует отдельно, и ошибка одного не мешает остальным. */
import './src/ui/startup-splash.js';
import { TAG, report } from './src/core/guard.js';
import { isPhone } from './src/core/phone.js';
import { startShell } from './src/mobile/pt/shell.js';
import { createApi as createArchive, watchCharacters } from './src/ui/archive.js';
import { getSettings, saver } from './src/core/settings.js';
import { createStore, createServerIo } from './src/core/store.js';
import { startTheme } from './src/ui/theme.js';
import { startWall } from './src/ui/wall.js';
import { startSettingsPanel } from './src/ui/settings-panel.js';
import { startSidebar } from './src/ui/sidebar.js';
import { startWindows } from './src/ui/windows.js';
import { startAtrium } from './src/ui/atrium.js';
import { startSharp } from './src/ui/sharp.js';
import { startCvd } from './src/ui/cvd.js';
import { startLowVision } from './src/ui/lowvision.js';
import { startHiddenCount } from './src/ui/hidden-count.js';import { startArchive, startArchiveItem } from './src/ui/archive.js';
import { startInputBar } from './src/ui/inputbar.js';
import { startChatMenu } from './src/ui/chatmenu.js';
import { startRegenNote } from './src/ui/regen-note.js';
import { startLockPersona } from './src/ui/lock-persona.js';
import { startCheckApi } from './src/ui/check-api.js';
import { startExtensionsLib } from './src/ui/extensions-lib.js';
import { startLoreLib } from './src/ui/lore-lib.js';
import { startLoreEditor } from './src/ui/lore-editor.js';
import { startPersonaLib } from './src/ui/persona-lib.js';
import { startCharactersLib } from './src/ui/characters-lib.js';
import { startChats } from './src/ui/chats.js';
import { startHand } from './src/ui/hand.js';
import { startLoreTrace } from './src/ui/lore-trace.js';
import { startHelpers } from './src/helpers/index.js';
import { startTabGuard } from './src/ui/tabguard.js';
import { startCrenel } from './src/ui/crenel.js';
import { startPromptDock } from './src/ui/promptdock.js';
import { startScales } from './src/ui/scales.js';
import { startTrophies } from './src/ui/trophies.js';
import { startNewYear } from './src/ui/newyear.js';
import { startSnow } from './src/ui/snow.js';
import { startNyTree } from './src/ui/nytree.js';
import { startNyGlobe } from './src/ui/nyglobe.js';

/** start(deps) может вернуть функцию отката: она снимает всё, что модуль добавил. Порядок важен: фон и панель читают тему. */
const MODULES = [
  { name: 'тема', start: deps => startTheme(document, deps) },
  { name: 'чёткие картинки', start: deps => startSharp(document, deps) },
  { name: 'фильтр цветовой слепоты', start: deps => startCvd(document, deps) },
  { name: 'режим для слабовидящих', start: deps => startLowVision(document, deps) },
  { name: 'новый год', start: deps => startNewYear(document, deps) },
  { name: 'фон', start: deps => startWall(document, deps) },
  { name: 'окна', start: deps => startWindows(document, deps) },
  { name: 'архив', start: deps => startArchive(document, deps) },
  { name: 'все чаты', start: deps => startChats(document, deps) },
  { name: 'атриум', start: deps => startAtrium(document, deps) },
  { name: 'мастерская', defer: true, start: deps => startExtensionsLib(document, deps) },
  { name: 'александрия', defer: true, start: deps => startLoreLib(document, deps) },
  { name: 'свиток лорбука', defer: true, start: deps => startLoreEditor(document, deps) },
  { name: 'трофеи', start: deps => startTrophies(document, deps) },
  { name: 'пантеон', start: deps => startCharactersLib(document, deps) },
  { name: 'маски', defer: true, start: deps => startPersonaLib(document, deps) },
  { name: 'панель ввода', start: deps => startInputBar(document, deps) },
  { name: 'меню чата', start: deps => startChatMenu(document, deps) },
  { name: 'перегенерация с правкой', start: deps => startRegenNote(document, deps) },
  { name: 'закрепление маски за чатом', defer: true, start: () => startLockPersona(document) },
  { name: 'проверка соединения', start: () => startCheckApi(document) },
  { name: 'убрать чат в архив', start: deps => startArchiveItem(document, deps) },
  { name: 'скрытые сообщения', start: () => startHiddenCount(document) },  { name: 'колонна', start: deps => startSidebar(document, deps) },
  { name: 'разбор лорбуков', defer: true, start: deps => startLoreTrace(document, deps) },
  { name: 'весы', defer: true, start: deps => startScales(document, deps) },
  { name: 'под рукой', start: deps => startHand(document, deps) },
  { name: 'помощники', start: deps => startHelpers(document, deps) },
  { name: 'панель настроек', start: deps => startSettingsPanel(document, deps) },
  { name: 'защита вкладок', defer: true, start: deps => startTabGuard(document, deps) },
  { name: 'зубцы', start: () => startCrenel(document) },
  { name: 'редактор промптов сбоку', start: deps => startPromptDock(document, deps) },
  { name: 'снег', start: deps => startSnow(document, deps) },
  { name: 'ёлка', start: deps => startNyTree(document, deps) },
  { name: 'снежный шар', start: deps => startNyGlobe(document, deps) },
];

/** Набор телефона по порядку: цвета, картинки и фон, затем оболочка, затем пункты родного меню чата. */
// чёткие картинки и единое меню чата здесь свои, из перенесённых модулей Pocket Tavern
const PHONE = ['тема', 'фон', 'фильтр цветовой слепоты', 'режим для слабовидящих', 'новый год', 'трофеи', 'телефон', 'весы', 'проверка соединения', 'убрать чат в архив', 'скрытые сообщения', 'снег', 'ёлка', 'снежный шар'];
const PHONE_ONLY = { 'телефон': { name: 'телефон', start: deps => {
  // архив нужен Галерее и пунктам меню чата
  deps.shared.archive = createArchive(deps.settings, deps.save, deps.shared.bus);
  const unwatch = watchCharacters(deps.shared.archive);
  const undo = startShell(document, deps);
  return () => { undo(); unwatch(); delete deps.shared.archive; };
} } };

let controller = null;

/**
 * Две темы одновременно воюют за одни элементы. Пудреница ставит на body класс pud-on:
 * если он есть, Колизей уступает и просит выключить одну из них.
 */
const FORCE = new URLSearchParams(globalThis.location?.search ?? '').has('col_force'); // отладка: ?col_force=1 обходит проверку
// на телефоне свой каркас есть и у Pocket Tavern (класс mt-on): два на одном экране не уживаются
const pocketActive = () => isPhone() && document.body.classList.contains('mt-on');
const rivalActive = () => !FORCE && (document.body.classList.contains('pud-on') || pocketActive());
const RIVAL_NOTE = 'Включена Пудреница: две темы вместе не работают. Выключите одну из них в Extensions → Manage extensions.';

function yieldToRival() {
  if (!controller || !rivalActive()) return;
  controller.stop();
  controller.yielded = true;
  const note = pocketActive() ? 'Включён Pocket Tavern: на телефоне он и Колизей вместе не работают. Выключите один из них в Extensions → Manage extensions.' : RIVAL_NOTE;
  console.warn(`${TAG} ${note}`);
  globalThis.toastr?.warning?.(note, 'Колизей');
}

/** Вызывается Таверной при активации расширения (manifest.json → hooks.activate). */
export async function init() {
  if (controller) return controller;
  const context = globalThis.SillyTavern?.getContext?.();
  if (!context) {
    report('запуск', new Error('нет SillyTavern.getContext()'));
    return null;
  }
  const settings = getSettings(context);
  const running = [];
  const failed = [];
  let stopped = false;
  // на телефоне настольная раскладка ломает Таверну: вместо неё свой телефонный набор модулей
  const phone = isPhone();
  const modules = phone ? PHONE.map(name => MODULES.find(module => module.name === name) ?? PHONE_ONLY[name]) : MODULES;
  const timing = [];   // сколько миллисекунд занял запуск каждого модуля (для диагностики)
  const shared = {};
  const stopAll = () => controller?.stop();
  // отдельное хранилище на сервере со слиянием по ключам; если оно недоступно, работаем через настройки Таверны, как раньше
  let save = saver(context);
  try {
    const script = await import('/script.js');
    const store = await createStore({
      settings,
      io: createServerIo(script),
      mirror: save,
      onError: error => { report('хранилище на сервере недоступно, настройки идут через Таверну', error); },
      onRemote: paths => globalThis.toastr?.info?.('Настройки изменились в другой вкладке. Обнови эту, чтобы увидеть новое.', 'Колизей', { timeOut: 8000 }),
    });
    if (store.isHealthy()) { getSettings(context); save = store.save; shared.store = store; }
  } catch (error) { report('запуск хранилища', error); }
  if (settings.enabled && !rivalActive()) {
    const deps = { context, settings, save, shared, stopAll, phone };
    const runModule = async module => {
      const began = performance.now();
      try {
        const undo = await module.start(deps);
        if (typeof undo === 'function') {
          if (stopped) { try { undo(); } catch (error) { report(`откат «${module.name}»`, error); } }
          else running.push({ name: module.name, undo });
        }
      } catch (error) {
        failed.push(module.name);
        report(`модуль «${module.name}»`, error);
      }
      timing.push([module.name, Math.round((performance.now() - began) * 10) / 10]);
    };
    for (const module of modules) if (!module.defer) await runModule(module);
    // отложенные модули ничего не отдают другим и ждут загрузки модулей самой Таверны: запускаем их после основных, не задерживая появление интерфейса
    const later = modules.filter(module => module.defer);
    const startLater = async () => { for (const module of later) if (!stopped) await runModule(module); };
    (globalThis.requestIdleCallback ?? (fn => setTimeout(fn, 50)))(startLater, { timeout: 1500 });
  }
  controller = {
    settings,
    failed,
    timing,
    modules: () => running.map(item => item.name),
    stop() {
      stopped = true;
      for (const { name, undo } of running.splice(0).reverse()) {
        try { undo(); } catch (error) { report(`откат «${name}»`, error); }
      }
    },
  };
  if (failed.length) console.warn(`${TAG} не запустились: ${failed.join(', ')}`);
  else if (controller.modules().length) console.info(`${TAG} запущен: ${controller.modules().join(', ')}`);
  // Пудреница может подняться позже нас (расширения стартуют параллельно): проверяем ещё раз
  if (settings.enabled && rivalActive()) yieldToRival();
  else setTimeout(yieldToRival, 2500);
  return controller;
}
