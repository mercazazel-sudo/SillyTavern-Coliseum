/**
 * Датчик движения телефона: читает DeviceMotionEvent и отдаёт толчки. Про шар и снег не знает.
 * Браузер даёт датчик только на защищённом адресе (https, localhost, 127.0.0.1); iPhone ещё спрашивает разрешение по касанию.
 */
import { report } from '../core/guard.js';

export const THRESHOLD = 2.5;    // м/с²: тише этого покой; лёгкое покачивание уже выше
const GRAVITY_TIME = 0.4;        // с: за это время фильтр привыкает к новому наклону телефона
const SILENCE = 2500;            // мс без событий: датчика нет или он выключен в браузере

/** Ускорение без силы тяжести, м/с². memory хранит оценку тяжести между событиями. null: в событии нет чисел. */
export function readAcceleration(event, memory) {
  const own = event.acceleration;
  if (own && Number.isFinite(own.x)) return { x: own.x, y: own.y ?? 0, z: own.z ?? 0 };
  const all = event.accelerationIncludingGravity;
  if (!all || !Number.isFinite(all.x)) return null;
  const now = { x: all.x, y: all.y ?? 0, z: all.z ?? 0 };
  if (!memory.gravity) memory.gravity = { ...now };
  const dt = event.interval > 1 ? event.interval / 1000 : event.interval || 0.016;   // старый Safari даёт секунды
  const keep = Math.exp(-dt / GRAVITY_TIME);
  const out = {};
  for (const k of ['x', 'y', 'z']) {
    memory.gravity[k] = memory.gravity[k] * keep + now[k] * (1 - keep);
    out[k] = now[k] - memory.gravity[k];
  }
  return out;
}

export function createMotion(view, { onShake, onState }) {
  const Motion = view.DeviceMotionEvent;
  const needsAsk = typeof Motion?.requestPermission === 'function';
  const info = { state: 'выключен', now: 0, peak: 0, shakes: 0, events: 0 };
  let memory = {}, on = false, allowed = !needsAsk, asking = false, timer = 0, shaking = false;

  const tell = state => { if (state) info.state = state; onState?.(info); };

  const handle = event => {
    try {
      const a = readAcceleration(event, memory);
      if (!a) { tell('датчик отдаёт пустые числа'); return; }
      const power = Math.hypot(a.x, a.y, a.z);
      info.events++;
      info.now = power;
      info.peak = Math.max(info.peak, power);
      if (power > THRESHOLD) {
        if (!shaking) info.shakes++;
        shaking = true;
        onShake(a, power - THRESHOLD);
      } else if (power < THRESHOLD * 0.6) shaking = false;
      if (info.events % 6 === 1 || power > THRESHOLD) tell('читаю');
    } catch (error) { report('датчик движения', error); }
  };

  const listen = () => {
    view.addEventListener('devicemotion', handle);
    view.clearTimeout(timer);
    timer = view.setTimeout(() => { if (on && !info.events) tell('датчик молчит'); }, SILENCE);
    tell('жду показаний');
  };

  function set(want) {
    if (want === on) return;
    on = want;
    if (!on) {
      view.removeEventListener('devicemotion', handle);
      view.clearTimeout(timer);
      memory = {};
      shaking = false;
      tell('выключен');
      return;
    }
    if (!view.isSecureContext) tell('адрес не защищён: нужен https или localhost');
    else if (!Motion) tell('в браузере нет датчика');
    else if (!allowed) tell('коснись шара, чтобы разрешить датчик');
    else listen();
  }

  /** Вызывать из обработчика касания: iPhone даёт спросить разрешение только так. */
  async function ask() {
    if (!on || allowed || asking || !view.isSecureContext) return;
    asking = true;
    try {
      allowed = (await Motion.requestPermission()) === 'granted';
      if (!allowed) tell('датчик запрещён в браузере');
      else if (on) listen();
    } catch (error) { report('разрешение на датчик', error); tell('не удалось спросить разрешение'); }
    asking = false;
  }

  return { set, ask, info };
}
