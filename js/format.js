// Работа с числами: разбор того, что ввёл студент, и красивый вывод.
// Здесь нет ничего про конкретную лабу.

// Пустое место для «нет значения».
export const DASH = '–';

// Превращает строку из поля ввода в число.
// Принимает «0,5», «0.5», « 12 ». Возвращает null, если пусто или не число.
export function parseNum(text) {
  if (text === undefined || text === null) return null;
  const s = String(text).trim().replace(',', '.');
  if (s === '') return null;
  // Только цифры, одна точка, необязательный минус в начале.
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  return Number(s);
}

// Сдвиг на одну триллионную долю: убирает ошибку двоичной записи при округлении.
function nudge(x) {
  return x * (1 + 1e-12);
}

// Как показать введённое значение в подстановке: как ввёл студент, но с запятой.
export function showInput(text) {
  return String(text).trim().replace('.', ',');
}

// Округление до sig значащих цифр и вывод с запятой.
// fmt(20.2) -> «20,2», fmt(0.0495049) -> «0,0495», fmt(120.6) -> «121».
export function fmt(x, sig = 3) {
  if (x === null || x === undefined || !Number.isFinite(x)) return DASH;
  if (x === 0) return '0';
  // Компьютер хранит 0,5975 как 0,59749999…, и обычное округление дало бы 0,597.
  // Чуть-чуть увеличиваем модуль, чтобы половина округлялась вверх, как в школе.
  const r = Number(nudge(x).toPrecision(sig));
  const digitsBeforeComma = Math.floor(Math.log10(Math.abs(r))) + 1;
  const decimals = Math.max(0, sig - digitsBeforeComma);
  let s = r.toFixed(decimals);
  s = s.replace('.', ',').replace('-', '−');
  return s;
}

// Проценты расхождения: всегда 2 знака после запятой («0,33»).
export function fmtPct(x) {
  if (x === null || x === undefined || !Number.isFinite(x)) return DASH;
  return nudge(x).toFixed(2).replace('.', ',');
}

// Значение с единицей: «20,2 Ом» или «–».
export function withUnit(x, unit, sig = 3) {
  const s = fmt(x, sig);
  return s === DASH ? DASH : s + ' ' + unit;
}
