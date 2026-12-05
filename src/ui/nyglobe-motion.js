/**
 * Датчик движения телефона: читает DeviceMotionEvent и отдаёт толчки. Про шар и снег не знает.
 * Браузер даёт датчик только на защищённом адресе (https, localhost, 127.0.0.1); iPhone ещё спрашивает разрешение по касанию.
 */
import { report } from '../core/guard.js';

export const THRESHOLD = 2.5;    // м/с²: тише этого покой; лёгкое покачивание уже выше
const GRAVITY_TIME = 0.4;        // с: за это время фильтр привыкает к новому наклону телефона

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

/** onShake(ускорение, превышение порога) зовётся на каждое показание громче порога, пока датчик включён через set(true). */
export function createMotion(view, { onShake }) {
  const Motion = view.DeviceMotionEvent;
  let memory = {}, on = false, allowed = typeof Motion?.requestPermission !== 'function', asking = false;
  const usable = () => !!Motion && view.isSecureContext;

  const handle = event => {
    try {
      const a = readAcceleration(event, memory);
      if (!a) return;
      const extra = Math.hypot(a.x, a.y, a.z) - THRESHOLD;
      if (extra > 0) onShake(a, extra);
    } catch (error) { report('датчик движения', error); }
  };

  function set(want) {
    if (want === on) return;
    on = want;
    if (!on) { view.removeEventListener('devicemotion', handle); memory = {}; }
    else if (usable() && allowed) view.addEventListener('devicemotion', handle);
  }

  /** Вызывать из обработчика касания: разрешение дают спросить только так. */
  async function ask() {
    if (!on || allowed || asking || !usable()) return;
    asking = true;
    try {
      allowed = (await Motion.requestPermission()) === 'granted';
      if (allowed && on) view.addEventListener('devicemotion', handle);
    } catch (error) { report('разрешение на датчик', error); }
    asking = false;
  }

  return { set, ask };
}
