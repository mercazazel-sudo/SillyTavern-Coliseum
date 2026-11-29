/** Значки телефонного интерфейса. Свиток тот же, что в настольном «Колизее» (inputbar.js). */
const PATHS = {
  temple: 'M3 9 12 4l9 5H3zM5 11v8M10 11v8M14 11v8M19 11v8M3 20h18',
  chat: 'M4 5h16v11H10l-5 4v-4H4z',
  book: 'M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2V4zM6 4a2 2 0 0 0-2 2v2h2M10 9h6M10 13h6',
  bars: 'M4 7h16M4 12h16M4 17h16',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  sliders: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
  palette: 'M12 4a8 8 0 1 0 0 16c2 0 1-2 2-3s6 1 6-5-4-8-8-8zM8 11h.01M11 8h.01M15 9h.01',
};

export const icon = name => `<svg class="cm-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;

export const SCROLL_SVG = '<svg class="col-scroll" viewBox="4.5 4 39 39" aria-hidden="true"><path class="sp" d="M11 12.5H37V35.5H11Z"/><path class="sh" d="M12 13H15V35H12Z"/><path class="sl" d="M17 19.5H31M17 23.5H33M17 27.5H29.5M17 31.5H32"/><path class="sd" d="M13.5 16.5Q14.5 15.5 15.5 16.5M32.5 16.5Q33.5 15.5 34.5 16.5"/><rect class="sr" x="6.5" y="5.5" width="35" height="8" rx="4"/><rect class="sr" x="6.5" y="34.5" width="35" height="8" rx="4"/><circle class="sk" cx="9.5" cy="9.5" r="1.8"/><circle class="sk" cx="38.5" cy="9.5" r="1.8"/><circle class="sk" cx="9.5" cy="38.5" r="1.8"/><circle class="sk" cx="38.5" cy="38.5" r="1.8"/><path class="sk" d="M15 8.5H33M15 39.5H33"/><path class="sr" d="M41.2 22.2C42.6 28.2 40.2 34 34.2 36.2 31.8 31.2 34.6 24.4 41.2 22.2Z"/><path class="sl" d="M40.4 24 33.6 37 31.6 40.6"/><path class="sd" d="M38.2 27.2 35.6 28.8M38.8 30.6 35.2 32.2M37.2 33.6 34.6 34.6"/></svg>';
