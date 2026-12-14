// SVG-схемы ЛР №1 (рис. 1.2, 1.3, 1.4), перерисованы по сканам методички.
// Схема – это просто строка с SVG. Её собирают маленькие функции ниже.
// Цвет линий – currentColor, поэтому схема правильно выглядит в тёмной теме.
// Текст с data-val="R1" движок заполнит рассчитанным значением (например «20,2 Ом»).

// Координаты: верхний провод y = 60, нижний y = 250.
const TOP = 60;
const BOT = 250;

// ---- Кирпичики ----

function line(x1, y1, x2, y2, cls = '') {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${cls ? ` class="${cls}"` : ''}/>`;
}

// Ломаная линия по точкам: wire([x1, y1], [x2, y2], ...)
function wire(...pts) {
  return `<polyline points="${pts.map((p) => p.join(',')).join(' ')}"/>`;
}

// Узел – залитая точка.
function dot(x, y) {
  return `<circle cx="${x}" cy="${y}" r="3.5" class="fill"/>`;
}

// Входной зажим – полый кружок.
function terminal(x, y) {
  return `<circle cx="${x}" cy="${y}" r="4.5" class="hollow"/>`;
}

// Резистор по ГОСТ: прямоугольник 50×20 (2,5 : 1). Горизонтальный и вертикальный.
function resH(cx, cy) {
  return `<rect x="${cx - 25}" y="${cy - 10}" width="50" height="20" class="hollow"/>`;
}
function resV(cx, cy) {
  return `<rect x="${cx - 10}" y="${cy - 25}" width="20" height="50" class="hollow"/>`;
}

// Лампа – круг с крестом.
function lamp(cx, cy, r = 9) {
  const d = r * 0.7;
  return (
    `<circle cx="${cx}" cy="${cy}" r="${r}" class="hollow"/>` +
    line(cx - d, cy - d, cx + d, cy + d) +
    line(cx - d, cy + d, cx + d, cy - d)
  );
}

// Текст. anchor: start (слева), middle (по центру), end (справа).
function text(x, y, str, anchor = 'middle', cls = '') {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}"${cls ? ` class="${cls}"` : ''}>${str}</text>`;
}

// Место для рассчитанного значения (движок впишет туда «20,2 Ом»).
function val(x, y, key, anchor = 'middle') {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" class="sv-val" data-val="${key}"></text>`;
}

// Стрелка от (x1, y1) к (x2, y2), наконечник на конце.
function arrow(x1, y1, x2, y2) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const bx = x2 - ux * 10; // основание наконечника
  const by = y2 - uy * 10;
  const p1 = [bx - uy * 4, by + ux * 4];
  const p2 = [bx + uy * 4, by - ux * 4];
  return (
    line(x1, y1, bx, by) +
    `<polygon points="${x2},${y2} ${p1.join(',')} ${p2.join(',')}" class="fill"/>`
  );
}

// Прибор: круг с буквой (A, V).
function meter(cx, cy, letter, sub = '') {
  const subText = sub ? `<tspan class="sv-sub" dy="4">${sub}</tspan>` : '';
  return (
    `<circle cx="${cx}" cy="${cy}" r="17" class="hollow"/>` +
    `<text x="${cx - (sub ? 3 : 0)}" y="${cy + 5}" text-anchor="middle" class="sv-meter">${letter}${subText}</text>`
  );
}

// Переносной вольтметр Vп справа: стрелки к точкам подключения (yTop, yBot), острие у xTo.
function voltmeter(cx, xTo, yTop, yBot) {
  const cy = (yTop + yBot) / 2;
  return (
    meter(cx, cy, 'V', 'п') +
    wire([cx, cy - 17], [cx, yTop], [xTo + 10, yTop]) +
    arrow(xTo + 11, yTop, xTo, yTop) +
    wire([cx, cy + 17], [cx, yBot], [xTo + 10, yBot]) +
    arrow(xTo + 11, yBot, xTo, yBot)
  );
}

// ---- Общая входная часть всех трёх схем ----
// Зажим → ламповый реостат → амперметр A → ваттметр P → точка a.
// Снизу: зажим → точка b. Слева стрелка U.
function inputPart() {
  const lampsY = [TOP - 24, TOP, TOP + 24];
  let s = '';

  // Входные зажимы и провод до реостата.
  s += terminal(20, TOP) + terminal(20, BOT);
  s += line(24.5, TOP, 44, TOP);

  // Ламповый реостат: три лампы параллельно между двумя шинами.
  s += line(44, lampsY[0], 44, lampsY[2]) + line(96, lampsY[0], 96, lampsY[2]);
  for (const y of lampsY) {
    s += line(44, y, 61, y) + lamp(70, y) + line(79, y, 96, y);
  }
  s += dot(44, TOP) + dot(96, TOP);

  // Амперметр.
  s += line(96, TOP, 123, TOP) + meter(140, TOP, 'A');
  s += line(157, TOP, 200, TOP);

  // Ваттметр: токовая обмотка – толстая горизонтальная линия,
  // обмотка напряжения – вертикальная; «*» – генераторные зажимы.
  s += `<circle cx="230" cy="${TOP}" r="18" class="hollow"/>`;
  s += line(200, TOP, 260, TOP, 'thick');
  s += line(230, TOP - 32, 230, BOT); // обмотка напряжения уходит вниз на нижний провод
  s += wire([230, TOP - 32], [200, TOP - 32], [200, TOP]); // петля к входу токовой обмотки
  s += dot(200, TOP) + dot(230, TOP - 32) + dot(230, BOT);
  s += text(208, TOP - 6, '*', 'middle', 'sv-star');
  s += text(239, TOP - 34, '*', 'middle', 'sv-star');
  s += text(252, TOP - 24, 'P', 'start', 'sv-label');
  s += val(240, TOP + 30, 'P', 'start');

  // До точки a.
  s += line(260, TOP, 290, TOP) + dot(290, TOP) + text(290, TOP - 10, 'a', 'middle', 'sv-label');

  // Нижний провод до точки b.
  s += line(24.5, BOT, 290, BOT) + dot(290, BOT) + text(290, BOT + 20, 'b', 'middle', 'sv-label');

  // Стрелка U между входными зажимами.
  s += arrow(30, TOP + 40, 30, BOT - 22);
  s += text(42, 160, 'U', 'start', 'sv-label');
  s += val(42, 177, 'U', 'start');

  return s;
}

function svg(body, label) {
  return `<svg class="scheme" viewBox="0 0 720 290" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

// ---- Рис. 1.2. Последовательное соединение ----
function series() {
  let s = inputPart();
  // R₁ по верху.
  s += line(290, TOP, 335, TOP) + resH(360, TOP) + line(385, TOP, 540, TOP);
  s += text(360, TOP - 18, 'R₁', 'middle', 'sv-label') + val(360, TOP + 28, 'R1');
  // Стрелка тока I под R₁.
  s += arrow(335, TOP + 45, 385, TOP + 45);
  s += text(327, TOP + 50, 'I', 'end', 'sv-label') + val(393, TOP + 50, 'I', 'start');
  // R₂ справа вертикально.
  s += line(540, TOP, 540, 130) + resV(540, 155) + line(540, 180, 540, BOT);
  s += text(524, 150, 'R₂', 'end', 'sv-label') + val(524, 167, 'R2', 'end');
  // R₃ по низу до точки b.
  s += line(540, BOT, 425, BOT) + resH(400, BOT) + line(375, BOT, 290, BOT);
  s += text(400, BOT - 18, 'R₃', 'middle', 'sv-label') + val(400, BOT + 28, 'R3');
  // Vп на R₂.
  s += voltmeter(640, 552, 110, 200);
  return svg(s, 'Схема последовательного соединения R1, R2, R3');
}

// Параллельная ветвь: резистор между верхней и нижней шиной, стрелка тока слева.
function branch(x, n) {
  const sub = '₁₂₃'[n - 1];
  let s = line(x, TOP, x, 130) + resV(x, 155) + line(x, 180, x, BOT);
  s += text(x + 16, 150, 'R' + sub, 'start', 'sv-label') + val(x + 16, 167, 'R' + n, 'start');
  s += arrow(x - 24, 135, x - 24, 175);
  s += text(x - 24, 193, 'I' + sub, 'middle', 'sv-label') + val(x - 24, 209, 'I' + n);
  return s;
}

// ---- Рис. 1.3. Параллельное соединение ----
function parallel() {
  let s = inputPart();
  s += line(290, TOP, 580, TOP) + line(290, BOT, 580, BOT);
  s += branch(380, 1) + branch(480, 2) + branch(580, 3);
  s += dot(380, TOP) + dot(480, TOP) + dot(380, BOT) + dot(480, BOT);
  // Общий ток I после ваттметра.
  s += arrow(298, TOP + 22, 338, TOP + 22);
  s += text(318, TOP + 15, 'I', 'middle', 'sv-label') + val(318, TOP + 40, 'I');
  s += voltmeter(680, 592, 110, 200);
  return svg(s, 'Схема параллельного соединения R1, R2, R3');
}

// ---- Рис. 1.4. Смешанное соединение ----
function mixed() {
  let s = inputPart();
  // R₁ по верху, затем две параллельные ветви R₂ и R₃.
  s += line(290, TOP, 365, TOP) + resH(390, TOP) + line(415, TOP, 580, TOP);
  s += text(390, TOP - 18, 'R₁', 'middle', 'sv-label') + val(390, TOP + 28, 'R1');
  s += line(290, BOT, 580, BOT);
  s += branch(470, 2) + branch(580, 3);
  s += dot(470, TOP) + dot(470, BOT);
  // Ток I₁ после ваттметра.
  s += arrow(296, TOP + 22, 330, TOP + 22);
  s += text(313, TOP + 15, 'I₁', 'middle', 'sv-label') + val(313, TOP + 40, 'I1');
  s += voltmeter(680, 592, 110, 200);
  return svg(s, 'Схема смешанного соединения: R1 последовательно с R2 и R3, включёнными параллельно');
}

export const schemes = {
  ser: series(),
  par: parallel(),
  mix: mixed(),
};
