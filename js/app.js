// Движок: рисует страницу лабы, принимает ввод, пересчитывает и печатает.
// Про конкретную лабу здесь ничего нет – всё берётся из описания в js/labs/.

import { LABS } from './labs/list.js';
import { computeLab, fieldState, THRESHOLDS } from './calc.js';
import { fmt, fmtPct, showInput, DASH } from './format.js';

const root = document.getElementById('app');

// Текущая лаба и её данные (то, что ввёл студент).
let lab = null;
let state = null;

// ================= Роутинг: #lab1 – лаба, пусто – список =================

function route() {
  const id = location.hash.slice(1);
  const found = LABS.find((l) => l.id === id);
  if (found) {
    lab = found;
    state = load(lab);
    renderLab();
  } else {
    lab = null;
    renderList();
  }
  window.scrollTo(0, 0);
}

// ================= Сохранение в localStorage =================
// Если localStorage недоступен (приватный режим и т. п.), всё работает, просто без сохранения.

function storageKey(l) {
  return 'toe-labs:' + l.id;
}

function emptyState(l) {
  return {
    header: { fio: '', group: '', date: today() },
    devices: l.devices.map((name) => [name, '', '', '', '']),
    inputs: {},
    conclusions: '',
    example: false,
    tab: l.experiments[0].id,
  };
}

function load(l) {
  const base = emptyState(l);
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(l)));
    if (saved && typeof saved === 'object') return { ...base, ...saved };
  } catch (e) {
    // нет доступа или испорченные данные – начинаем с чистого листа
  }
  return base;
}

function save() {
  try {
    localStorage.setItem(storageKey(lab), JSON.stringify(state));
  } catch (e) {
    // не получилось сохранить – не страшно
  }
}

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Защита от HTML в том, что ввёл пользователь.
function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ================= Страница со списком лаб =================

function renderList() {
  document.title = 'Лабораторные по ТОЭ';
  root.innerHTML = `
    <main class="page home">
      <h1>Лабораторные работы по ТОЭ</h1>
      <p class="muted">Схема, ввод замеров, расчёты, таблицы и проверка законов. Данные хранятся только в этом браузере.</p>
      <ul class="lab-list">
        ${LABS.map(
          (l) => `<li><a href="#${l.id}"><span class="lab-num">ЛР №${l.number}</span><span>${l.title}</span></a></li>`
        ).join('')}
      </ul>
      <p class="muted small">Остальные работы методички будут добавлены позже.</p>
    </main>`;
}

// ================= Страница лабы =================

function renderLab() {
  document.title = `ЛР №${lab.number}. ${lab.title}`;
  const h = state.header;

  root.innerHTML = `
    <header class="topbar">
      <a href="#" class="back">← Все работы</a>
      <div class="actions">
        <button type="button" data-action="example">Заполнить пример</button>
        <button type="button" data-action="clear">Очистить</button>
        <button type="button" data-action="print" class="primary">Печать / PDF</button>
      </div>
    </header>

    <main class="page">
      <h1><span class="lab-num">Лабораторная работа №${lab.number}</span>${lab.title}</h1>
      <p class="example-flag" data-out="example" hidden>Заполнено примером. Данные выдуманы – замените своими замерами.</p>

      <section class="report-head">
        <label class="field"><span class="f-name">ФИО</span>
          <input type="text" data-head="fio" value="${esc(h.fio)}" autocomplete="name"></label>
        <label class="field"><span class="f-name">Группа</span>
          <input type="text" data-head="group" value="${esc(h.group)}"></label>
        <label class="field"><span class="f-name">Дата</span>
          <input type="date" data-head="date" value="${esc(h.date)}"></label>
      </section>

      <p class="goal"><b>Цель работы:</b> ${lab.goal}</p>

      <details class="theory no-print">
        <summary>Теория кратко</summary>
        <ul>${lab.theory.map((t) => `<li>${t}</li>`).join('')}</ul>
      </details>

      <section class="block">
        <h2>1. Приборы</h2>
        ${devicesHtml()}
      </section>

      <nav class="tabs no-print" role="tablist">
        ${lab.experiments
          .map(
            (e, i) =>
              `<button type="button" role="tab" data-action="tab" data-tab="${e.id}" aria-selected="${e.id === state.tab}">${i + 1}. ${e.tab}</button>`
          )
          .join('')}
      </nav>

      ${lab.experiments.map((e, i) => experimentHtml(e, i)).join('')}

      <section class="block conclusions">
        <h2>${lab.experiments.length + 2}. Выводы</h2>
        <div data-out="summary"></div>
        <label class="field wide no-print"><span class="f-name">Свои выводы</span>
          <textarea data-concl rows="5" placeholder="Сформулируйте выводы своими словами">${esc(state.conclusions)}</textarea></label>
        <div class="print-only print-text" data-out="concl-print"></div>
      </section>

      <details class="questions no-print">
        <summary>Контрольные вопросы</summary>
        <ol>${lab.questions.map((q) => `<li>${q}</li>`).join('')}</ol>
      </details>
    </main>`;

  update();
}

// ---- Таблица приборов (п. 1) ----

function devicesHtml() {
  const heads = ['Прибор', 'Система / тип', 'Предел измерения', 'Класс точности', 'Цена деления'];
  return `
    <div class="table-wrap">
      <table class="devices">
        <thead><tr>${heads.map((t) => `<th>${t}</th>`).join('')}<th class="no-print"></th></tr></thead>
        <tbody>
          ${state.devices
            .map(
              (row, r) => `<tr>${row
                .map((cell, c) => `<td><input type="text" data-dev="${r},${c}" value="${esc(cell)}" aria-label="${heads[c]}"></td>`)
                .join('')}<td class="no-print"><button type="button" class="link" data-action="del-device" data-row="${r}">Удалить</button></td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
    <button type="button" class="no-print" data-action="add-device">Добавить прибор</button>`;
}

// ---- Один опыт ----

function experimentHtml(exp, i) {
  const fields = exp.inputs.map((f) => fieldHtml(exp, f, false));
  const inherited = (exp.inherit || []).map((f) => fieldHtml(exp, f, true));

  return `
    <section class="block exp" data-exp-panel="${exp.id}" role="tabpanel" ${exp.id === state.tab ? '' : 'hidden'}>
      <h2>${i + 2}. ${exp.title}</h2>

      <figure class="scheme-wrap" data-scheme="${exp.id}">
        <div class="scheme-scroll">${exp.scheme}</div>
        <figcaption>${exp.figure}</figcaption>
      </figure>

      <fieldset class="inputs no-print">
        <legend>Замеры</legend>
        <div class="fields">${fields.join('')}</div>
        ${
          inherited.length
            ? `<p class="small muted">Сопротивления подставляются из опыта 1. Чтобы задать своё значение, введите его; пустое поле – снова из опыта 1.</p>
               <div class="fields">${inherited.join('')}</div>`
            : ''
        }
      </fieldset>

      <h3>Таблица результатов</h3>
      <div class="table-wrap" data-out="table-${exp.id}"></div>

      <h3>Расчёт</h3>
      <ol class="steps" data-out="steps-${exp.id}"></ol>

      <h3>Проверка законов</h3>
      <ul class="checks" data-out="checks-${exp.id}"></ul>

      ${(exp.notes || []).map((n) => `<p class="note">${n}</p>`).join('')}
    </section>`;
}

function fieldHtml(exp, f, isInherited) {
  const raw = (state.inputs[exp.id] || {})[f.key] ?? '';
  const id = `in-${exp.id}-${f.key}`;
  const hint = isInherited ? '' : f.hint;
  return `
    <div class="field">
      <label class="f-name" for="${id}">${lab.symbols[f.key]}, ${unitOf(f.key)}</label>
      <input id="${id}" type="text" inputmode="decimal" autocomplete="off"
        data-exp="${exp.id}" data-key="${f.key}" value="${esc(raw)}">
      <span class="f-hint" data-hint="${exp.id}-${f.key}">${hint}</span>
    </div>`;
}

function unitOf(key) {
  return lab.units[key[0]] || '';
}

// ================= Пересчёт и вывод результатов =================

function update() {
  const results = computeLab(lab, state);

  for (const exp of lab.experiments) {
    const res = results[exp.id];
    const raw = state.inputs[exp.id] || {};

    // Как показать величину: введённую – как ввёл студент, рассчитанную – с округлением.
    const shown = (key, sig = 3) => {
      const isOwnInput =
        exp.inputs.some((f) => f.key === key) || (res.source[key] === 'manual');
      if (isOwnInput && fieldState(raw[key]) === 'ok' && sig === 3) return showInput(raw[key]);
      return fmt(res.values[key] ?? null, sig);
    };
    const shownUnit = (key, sig) => {
      const s = shown(key, sig);
      return s === DASH ? DASH : `${s} ${unitOf(key)}`;
    };

    updateFields(exp, res, raw);
    updateScheme(exp, shownUnit);
    q(`[data-out="table-${exp.id}"]`).innerHTML = tableHtml(exp, shown);
    q(`[data-out="steps-${exp.id}"]`).innerHTML = exp.steps.map((s) => stepHtml(s, shown, shownUnit)).join('');
    q(`[data-out="checks-${exp.id}"]`).innerHTML = res.checks.map((c) => checkHtml(c, shownUnit)).join('');
  }

  q('[data-out="summary"]').innerHTML = summaryHtml(results);
  q('[data-out="concl-print"]').textContent = state.conclusions;
  q('[data-out="example"]').hidden = !state.example;
}

function q(sel) {
  return root.querySelector(sel);
}

// Подсветка плохих полей и подсказки у унаследованных величин.
function updateFields(exp, res, raw) {
  const all = [...exp.inputs, ...(exp.inherit || [])];
  for (const f of all) {
    const input = q(`input[data-exp="${exp.id}"][data-key="${f.key}"]`);
    const hint = q(`[data-hint="${exp.id}-${f.key}"]`);
    const st = fieldState(raw[f.key]);
    input.classList.toggle('is-invalid', st === 'invalid');
    input.setAttribute('aria-invalid', st === 'invalid' ? 'true' : 'false');

    const isInherited = (exp.inherit || []).includes(f);
    if (isInherited) {
      const autoValue = res.source[f.key] === 'auto' ? res.values[f.key] : null;
      input.placeholder = autoValue !== null && autoValue !== undefined ? fmt(autoValue) : '';
      if (st === 'invalid') hint.textContent = 'нужно положительное число';
      else if (res.source[f.key] === 'manual') hint.textContent = 'введено вручную';
      else hint.textContent = autoValue != null ? `из ${f.fromTitle}` : `нет данных из ${f.fromTitle}`;
      hint.classList.toggle('is-error', st === 'invalid');
    } else {
      hint.textContent = st === 'invalid' ? 'нужно положительное число' : f.hint;
      hint.classList.toggle('is-error', st === 'invalid');
    }
  }
}

// Значения прямо на схеме.
function updateScheme(exp, shownUnit) {
  const svg = q(`[data-scheme="${exp.id}"] svg`);
  svg.querySelectorAll('[data-val]').forEach((t) => {
    const s = shownUnit(t.dataset.val);
    t.textContent = s === DASH ? '' : s;
  });
}

function tableHtml(exp, shown) {
  const cols = exp.table.columns;
  return `
    <table class="results">
      <thead><tr><th>Участок цепи</th>${cols.map((c) => `<th>${c.title}</th>`).join('')}</tr></thead>
      <tbody>
        ${exp.table.rows
          .map((r) => `<tr><th scope="row">${r.name}</th>${cols.map((c) => `<td>${shown(r.cells[c.key])}</td>`).join('')}</tr>`)
          .join('')}
      </tbody>
    </table>`;
}

// «R₁ = U₁ / I = 10,1 / 0,50 = 20,2 Ом»
function stepHtml(step, shown, shownUnit) {
  const formula = step.expr.replace(/\{(\w+)\}/g, (_, k) => lab.symbols[k]);
  const subst = step.expr.replace(/\{(\w+)\}/g, (_, k) => shown(k));
  const result = shownUnit(step.key);
  const tail = result === DASH ? DASH : `${subst} = <b>${result}</b>`;
  return `<li>${lab.symbols[step.key]} = ${formula} = ${tail}</li>`;
}

const STATUS_TEXT = {
  ok: 'подтверждается',
  warn: 'допустимо, проверьте замеры',
  bad: 'не подтверждается',
  none: 'нет данных',
};

// В проверках – 4 значащие цифры, чтобы 120,6 и 121 не выглядели одинаково.
function checkHtml(c, shownUnit) {
  const rightFormula = c.expr.replace(/\{(\w+)\}/g, (_, k) => lab.symbols[k]);
  return `
    <li class="check st-${c.status}">
      <div class="c-law">${c.law}: ${lab.symbols[c.left]} = ${rightFormula}</div>
      <div class="c-eq">
        <span>${lab.symbols[c.left]} = ${shownUnit(c.left, 4)}</span>
        <span>${rightFormula} = ${shownUnit(c.right, 4)}</span>
      </div>
      <div class="c-delta">δ = ${c.delta === null ? DASH : fmtPct(c.delta) + ' %'}
        <span class="badge">${STATUS_TEXT[c.status]}</span></div>
    </li>`;
}

// Автоматическая сводка для п. «Выводы».
function summaryHtml(results) {
  let html = '';
  let maxDelta = null;
  let total = 0;
  let passed = 0;

  for (const exp of lab.experiments) {
    const items = results[exp.id].checks.map((c) => {
      if (c.delta !== null) {
        total++;
        if (c.status === 'ok') passed++;
        maxDelta = maxDelta === null ? c.delta : Math.max(maxDelta, c.delta);
      }
      const rightFormula = c.expr.replace(/\{(\w+)\}/g, (_, k) => lab.symbols[k]);
      const d = c.delta === null ? '' : `, δ = ${fmtPct(c.delta)} %`;
      return `<li class="st-${c.status}">${c.law} (${lab.symbols[c.left]} = ${rightFormula}): <span class="s-word">${STATUS_TEXT[c.status]}</span>${d}</li>`;
    });
    html += `<h3>${exp.title}</h3><ul class="summary">${items.join('')}</ul>`;
  }

  let head;
  if (total === 0) {
    head = 'Введите замеры – здесь появится сводка по проверке законов.';
  } else if (passed === total) {
    head = `Все проверенные соотношения (${total}) подтверждаются: наибольшее расхождение ${fmtPct(maxDelta)} %, это в пределах ${THRESHOLDS.ok} %.`;
  } else {
    head = `Подтверждаются ${passed} из ${total} проверенных соотношений. Наибольшее расхождение ${fmtPct(maxDelta)} %.`;
  }
  return `<p>${head}</p>${html}<p class="small muted">Пороги: до ${THRESHOLDS.ok} % – в норме, до ${THRESHOLDS.warn} % – допустимо, больше – не подтверждается.</p>`;
}

// ================= Ввод =================

root.addEventListener('input', (ev) => {
  if (!lab) return;
  const t = ev.target;

  if (t.dataset.exp) {
    // Замер в опыте.
    const exp = t.dataset.exp;
    state.inputs[exp] = state.inputs[exp] || {};
    state.inputs[exp][t.dataset.key] = t.value;
    state.example = false;
  } else if (t.dataset.head) {
    state.header[t.dataset.head] = t.value;
  } else if (t.dataset.dev) {
    const [r, c] = t.dataset.dev.split(',').map(Number);
    state.devices[r][c] = t.value;
  } else if ('concl' in t.dataset) {
    state.conclusions = t.value;
  } else {
    return;
  }
  save();
  update();
});

root.addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-action]');
  if (!btn || !lab) return;

  switch (btn.dataset.action) {
    case 'tab':
      state.tab = btn.dataset.tab;
      save();
      root.querySelectorAll('[data-action="tab"]').forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
      root.querySelectorAll('[data-exp-panel]').forEach((p) => (p.hidden = p.dataset.expPanel !== state.tab));
      break;

    case 'example': {
      const hasData = Object.values(state.inputs).some((o) => Object.values(o).some((v) => String(v).trim() !== ''));
      if (hasData && !confirm('Заменить введённые замеры примером?')) return;
      state.inputs = {};
      for (const exp of lab.experiments) state.inputs[exp.id] = { ...exp.example };
      state.example = true;
      save();
      renderLab();
      break;
    }

    case 'clear':
      if (!confirm('Очистить все поля, включая ФИО и выводы?')) return;
      state = emptyState(lab);
      save();
      renderLab();
      break;

    case 'print':
      window.print();
      break;

    case 'add-device':
      state.devices.push(['', '', '', '', '']);
      save();
      renderLab();
      break;

    case 'del-device':
      state.devices.splice(Number(btn.dataset.row), 1);
      save();
      renderLab();
      break;
  }
});

// ================= Запуск =================
// В самом конце файла: к этому моменту все функции и константы выше уже объявлены.

window.addEventListener('hashchange', route);
route();
