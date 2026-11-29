/**
 * Кнопка «назад» телефона. Браузер не знает о наших шторках и страницах и сразу уходит из Таверны. Поэтому держим
 * в истории лишние записи: «назад» тратится на них, а мы делаем один шаг назад внутри. Записи есть и на главной:
 * там шаг назад — это вопрос, закрывать ли Таверну.
 *
 * Chrome на Android пропускает записи, добавленные без касания, причём один такой push портит и весь уже положенный
 * запас. Поэтому запас кладём только по настоящему касанию, а после «назад» не досыпаем, пока он не кончился.
 */
import { report } from './st.js';

const RESERVE = 5;   // столько «назад» подряд выдержим без единого касания

export function startBackButton(win, { step }) {
  const { history } = win;
  let level = 0;         // сколько наших записей этой загрузки сейчас под ногами
  let leaving = false;   // человек решил уйти: записи не восстанавливаем, пока он снова не коснётся экрана
  let timer = 0;

  // mtDepth: сколько наших записей лежит под текущей (после перезагрузок страницы они накапливаются)
  const depth = () => history.state?.mtDepth ?? 0;

  // записи, оставшиеся после перезагрузки страницы, своими не считаем: шаг назад по ним перезагрузил бы Таверну ещё раз
  if (history.state?.mtBack) history.replaceState({ ...history.state, mtBack: false }, '');
  const floor = depth();
  const own = () => (history.state?.mtBack ? depth() - floor : 0);

  const fill = want => {
    try {
      if (leaving) return;
      level = own();
      for (; level < want; level++) history.pushState({ ...history.state, mtBack: true, mtDepth: depth() + 1 }, '');
    } catch (error) { report('кнопка «назад»', error); }
  };
  const keep = () => { if (own() === 0) fill(1); };   // без касания добавляем только самую нужную запись

  const onPop = () => {
    const now = own();
    const wentBack = now < level;
    level = now;
    if (!wentBack || leaving) return;
    try { step(); }
    catch (error) { report('шаг назад', error); }
    keep();   // сразу: второе быстрое «назад» не должно проскочить мимо записи
    win.setTimeout(keep, 350);
  };
  const onClick = event => {
    if (!event.isTrusted) return;   // .click() из кода — не касание
    leaving = false;
    win.setTimeout(() => fill(RESERVE), 0);   // сразу после касания: так браузер считает записи настоящими
  };

  win.addEventListener('popstate', onPop);
  win.document.addEventListener('click', onClick, true);
  timer = win.setInterval(keep, 500);
  keep();

  return {
    /** Уйти туда, откуда открыли Таверну. Если уходить некуда, зовёт stuck: тогда остаётся нажать «назад» самому. */
    leave(stuck) {
      leaving = true;
      level = 0;
      let gone = false;
      const mark = () => { gone = true; };
      // beforeunload приходит в начале перехода, pagehide только с ответом новой страницы: на медленной сети это долго
      const SIGNS = ['beforeunload', 'pagehide'];
      for (const type of SIGNS) win.addEventListener(type, mark, { once: true });
      history.go(-(depth() + 1));
      win.setTimeout(() => {
        for (const type of SIGNS) win.removeEventListener(type, mark);
        if (gone || !leaving || !history.state?.mtBack) return;   // коснулся экрана — значит, остался
        history.go(-depth());   // сразу на самую нижнюю свою запись: следующее «назад» уже закроет
        stuck();
      }, 1500);
    },
    stop() {
      win.clearInterval(timer);
      win.removeEventListener('popstate', onPop);
      win.document.removeEventListener('click', onClick, true);
    },
  };
}
