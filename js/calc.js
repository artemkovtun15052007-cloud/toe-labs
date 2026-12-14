// Расчётное ядро: безопасная арифметика и пересчёт всей лабы.
// Без DOM, поэтому этот файл можно проверять из node (см. tests/).

import { parseNum } from './format.js';

// Пороги цвета для проверок законов, в процентах. Меняются только здесь.
export const THRESHOLDS = { ok: 5, warn: 10 };

// ---- Безопасная арифметика ----
// Если хоть одно значение null (не введено или ошибка), результат тоже null.
// Так расчёт никогда не падает, а на экране будет «–».

export function add(...xs) {
  if (xs.some((x) => x === null)) return null;
  return xs.reduce((sum, x) => sum + x, 0);
}

export function mul(a, b) {
  if (a === null || b === null) return null;
  return a * b;
}

export function div(a, b) {
  if (a === null || b === null || b === 0) return null;
  return a / b;
}

// Расхождение δ = |a − b| / b · 100 %.
// a – измеренная (общая) величина, b – сумма по участкам.
export function delta(a, b) {
  if (a === null || a === undefined || b === null || b === undefined || b === 0) return null;
  return (Math.abs(a - b) / Math.abs(b)) * 100;
}

// Статус проверки по δ: 'ok' (зелёный), 'warn' (жёлтый), 'bad' (красный), 'none'.
export function status(d) {
  if (d === null) return 'none';
  if (d <= THRESHOLDS.ok) return 'ok';
  if (d <= THRESHOLDS.warn) return 'warn';
  return 'bad';
}

// Годится ли введённое значение. Пусто – это не ошибка (просто ещё не ввели).
// Ошибка: не число, ноль или отрицательное (в ЛР все замеры положительные).
export function fieldState(text) {
  if (text === undefined || text === null || String(text).trim() === '') return 'empty';
  const x = parseNum(text);
  if (x === null) return 'invalid';
  if (x <= 0) return 'invalid';
  return 'ok';
}

// ---- Пересчёт всей лабы ----
// data.inputs = { idОпыта: { ключ: 'строка из поля' } }
// Возвращает { idОпыта: { values, source, checks } }.
//   values – все величины опыта (введённые и рассчитанные), без округления;
//   source – откуда взята унаследованная величина: 'auto' (из другого опыта) или 'manual';
//   checks – проверки законов с δ и статусом.
export function computeLab(lab, data) {
  const inputs = (data && data.inputs) || {};
  const results = {};

  for (const exp of lab.experiments) {
    const raw = inputs[exp.id] || {};
    const v = {};
    const source = {};

    // Замеры этого опыта. Плохое значение считаем «нет значения».
    for (const f of exp.inputs) {
      v[f.key] = fieldState(raw[f.key]) === 'ok' ? parseNum(raw[f.key]) : null;
    }

    // Величины из предыдущего опыта (например, R₁ из опыта 1).
    // Если студент ввёл своё значение – берём его.
    for (const f of exp.inherit || []) {
      if (fieldState(raw[f.key]) === 'ok') {
        v[f.key] = parseNum(raw[f.key]);
        source[f.key] = 'manual';
      } else {
        const from = results[f.from];
        v[f.key] = from ? from.values[f.key] ?? null : null;
        source[f.key] = 'auto';
      }
    }

    const values = exp.compute(v);

    const checks = exp.checks.map((c) => {
      const d = delta(values[c.left], values[c.right]);
      return { ...c, a: values[c.left], b: values[c.right], delta: d, status: status(d) };
    });

    results[exp.id] = { values, source, checks };
  }

  return results;
}
