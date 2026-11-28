import { levelOf, DEFAULT_LEVEL } from './levels.js';

export const sum = values => values.reduce((a, b) => a + b, 0);
export const round = n => Math.floor(n + 0.5 + 1e-9);
export const format = value => value === null || value === undefined ? '—' : new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(value);
export function parseGrade(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const text = String(value).trim().replace(',', '.');
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(text) || Number(text) > 100) throw new Error('Not 0–100 arasında, en fazla iki ondalıklı olmalıdır.');
  return Number(text);
}
// Repeatable pseudo-random numbers: the same student always gets the same distribution.
const hash = value => { let h = 2166136261; for (const c of String(value)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
function random(seed) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (items, weights, next) => {
  let r = next() * sum(weights);
  for (let i = 0; i < items.length; i++) if ((r -= weights[i]) < 0) return items[i];
  return items.at(-1);
};

// How far a criterion strays from the scale's overall level: a criterion level is
// chosen with weight exp(-SPREAD · d²), d = criterion share − scale share. Levels next
// to the scale's share are common, a level further away is rare.
const SPREAD = 40;
// Criterion scores for a scale total, using only levels present in the reference.
// Every combination that reaches the total is possible; the seed picks one, so
// students with the same total get different criterion profiles.
const restCache = new Map();
export function allocate(rubric, target, seed = '') {
  const { criteria } = rubric, ratio = target / rubric.max;
  const weight = (c, p) => Math.exp(-SPREAD * (p / c.points.at(-1) - ratio) ** 2);
  // rest[i]: total of criteria i… → weighted number of ways to reach it.
  const key = `${rubric.id}:${target}`;
  let rest = restCache.get(key);
  if (!rest) {
    rest = Array.from({ length: criteria.length + 1 }, () => new Map());
    rest[criteria.length].set(0, 1);
    for (let i = criteria.length - 1; i >= 0; i--) for (const [t, w] of rest[i + 1]) for (const p of criteria[i].points) {
      if (t + p <= target) rest[i].set(t + p, (rest[i].get(t + p) || 0) + w * weight(criteria[i], p));
    }
    restCache.set(key, rest);
  }
  if (!rest[0].has(target)) throw new Error('Bu toplam, ölçeğin puan basamaklarıyla oluşturulamıyor.');
  const next = random(`${seed}|${rubric.id}|${target}`);
  let left = target;
  return criteria.map((c, i) => {
    const points = c.points.filter(p => rest[i + 1].has(left - p));
    const p = pick(points, points.map(p => weight(c, p) * rest[i + 1].get(left - p)), next);
    left -= p;
    return p;
  });
}
export const rubricsFor = (performance, level = DEFAULT_LEVEL) => levelOf(level).rubrics.filter(r => r.performance === performance);
const scaled = (total, rubric) => round(total / rubric.max * 100);
// A scale's share of the performance grade in hundredths, as the summary sheet computes it.
function share(formula, rubric, total) {
  if (formula === 'roundedQuarter') return round(total * .25) * 100;
  if (formula === 'quarter') return total * 25;
  if (formula === 'average') return scaled(total, rubric) * 25;
  return scaled(total, rubric) * rubric.weight;
}
export function calculate(scores, performance, level = DEFAULT_LEVEL) {
  const rubrics = rubricsFor(performance, level), { formula } = levelOf(level).performances[performance];
  const totals = rubrics.map(r => sum(scores[r.id]));
  const normalized = formula === 'roundedQuarter' || formula === 'quarter' ? totals : totals.map((t, i) => scaled(t, rubrics[i]));
  const contributions = totals.map((t, i) => share(formula, rubrics[i], t) / 100);
  return { totals, normalized, contributions, result: sum(totals.map((t, i) => share(formula, rubrics[i], t))) / 100 };
}
// Every total a scale can reach with its legal criterion levels.
const reachable = rubric => {
  let totals = new Set([0]);
  for (const c of rubric.criteria) totals = new Set([...totals].flatMap(t => c.points.map(p => t + p)));
  return [...totals].sort((a, b) => a - b);
};
const totalCache = new Map();
// The scale totals whose grade is nearest the target; among equals, the totals
// closest to the target on the 100-point scale (the most balanced distribution).
function chooseTotals(target, performance, level) {
  const key = `${level}:${performance}:${target}`;
  if (totalCache.has(key)) return totalCache.get(key);
  const rubrics = rubricsFor(performance, level), { formula } = levelOf(level).performances[performance];
  let states = new Map([[0, { cost: 0, totals: [] }]]);
  for (const r of rubrics) {
    const next = new Map(), options = reachable(r);
    for (const [score, entry] of states) for (const total of options) {
      const value = score + share(formula, r, total), cost = entry.cost + (scaled(total, r) - target) ** 2;
      if (!next.has(value) || cost < next.get(value).cost) next.set(value, { cost, totals: [...entry.totals, total] });
    }
    states = next;
  }
  const goal = round(target * 100);
  // Last tie-break as in the first release: the lower grade for the first performance,
  // the first totals in order for the weighted second performance.
  const firstTotals = (x, y) => { const i = x.findIndex((t, k) => t !== y[k]); return i < 0 ? 0 : x[i] - y[i]; };
  const order = (a, b) => formula === 'weighted' ? firstTotals(a[1].totals, b[1].totals) : a[0] - b[0];
  const selected = [...states].sort((a, b) => Math.abs(a[0] - goal) - Math.abs(b[0] - goal) || a[1].cost - b[1].cost || order(a, b))[0][1].totals;
  totalCache.set(key, selected);
  return selected;
}
// Other scale totals that give exactly the same grade as the balanced ones, each scale
// at most BAND points (100-point scale) from its balanced score. A student is then
// stronger in one scale and weaker in another, as real scores are. Weight
// exp(-Σd² / 2·SIGMA²), d = a scale's distance from its balanced score.
const BAND = 12, SIGMA = 5;
const optionCache = new Map();
function totalsOptions(target, performance, level) {
  const key = `${level}:${performance}:${target}`;
  if (optionCache.has(key)) return optionCache.get(key);
  const balanced = chooseTotals(target, performance, level);
  const rubrics = rubricsFor(performance, level), { formula } = levelOf(level).performances[performance];
  // Full marks stay full marks on every scale, even where rounding would allow less.
  if (balanced.every((t, i) => t === rubrics[i].max)) { optionCache.set(key, { list: [balanced], weights: [1] }); return optionCache.get(key); }
  const value = (r, t) => share(formula, r, t);
  const goal = sum(balanced.map((t, i) => value(rubrics[i], t)));
  const options = rubrics.map((r, i) => reachable(r).filter(t => Math.abs(scaled(t, r) - scaled(balanced[i], r)) <= BAND));
  // The last scale completes the grade: look its total up by the value still missing.
  const last = rubrics.length - 1, lastByValue = new Map();
  for (const t of options[last]) { const v = value(rubrics[last], t); lastByValue.set(v, [...(lastByValue.get(v) || []), t]); }
  const list = [];
  const walk = (i, score, totals) => {
    if (i === last) { for (const t of lastByValue.get(goal - score) || []) list.push([...totals, t]); return; }
    for (const t of options[i]) walk(i + 1, score + value(rubrics[i], t), [...totals, t]);
  };
  walk(0, 0, []);
  const weights = list.map(totals => Math.exp(-sum(totals.map((t, i) => (scaled(t, rubrics[i]) - scaled(balanced[i], rubrics[i])) ** 2)) / (2 * SIGMA ** 2)));
  const result = { list, weights };
  optionCache.set(key, result);
  return result;
}
export function distribute(value, performance, seed = '', level = DEFAULT_LEVEL) {
  const target = parseGrade(value);
  if (target === null) return null;
  const { list, weights } = totalsOptions(target, performance, level);
  const totals = pick(list, weights, random(`${seed}|${level}|${performance}|${target}`));
  const rubrics = rubricsFor(performance, level);
  const scores = Object.fromEntries(rubrics.map((r, i) => [r.id, allocate(r, totals[i], seed)]));
  const computed = calculate(scores, performance, level);
  return { ...computed, scores, target, exact: Math.abs(computed.result - target) < .001 };
}
// Criterion scores entered by the teacher, as in the source Excel sheets.
// null marks a criterion that has not been scored yet.
export function validShape(scores, performance, level = DEFAULT_LEVEL) {
  return Boolean(scores) && rubricsFor(performance, level).every(r => Array.isArray(scores[r.id]) && scores[r.id].length === r.criteria.length && scores[r.id].every((v, i) => v === null || r.criteria[i].points.includes(v)));
}
export const validScores = (scores, performance, level = DEFAULT_LEVEL) => validShape(scores, performance, level) && rubricsFor(performance, level).every(r => scores[r.id].every(v => v !== null));
export const emptyScores = (performance, level = DEFAULT_LEVEL) => Object.fromEntries(rubricsFor(performance, level).map(r => [r.id, r.criteria.map(() => null)]));
// Turns a typed criterion value into a legal level, or explains why it is not one.
export function criterionValue(rubric, index, text) {
  const value = String(text ?? '').trim();
  if (!value) return { value: null };
  const points = rubric.criteria[index].points;
  if (!/^\d{1,2}$/.test(value) || !points.includes(Number(value))) return { error: `Bu kriter için yalnızca ${rubric.criteria[index].ranges ? `${points[0]}–${points.at(-1)} arası tam sayı` : points.join(', ')} girilebilir.` };
  return { value: Number(value) };
}
export function evaluateStudent(student, level = DEFAULT_LEVEL) {
  return [1, 2].map(p => {
    const manual = student[`manual${p}`];
    if (manual && validShape(manual, p, level)) {
      const scores = Object.fromEntries(rubricsFor(p, level).map(r => [r.id, [...manual[r.id]]]));
      if (!validScores(scores, p, level)) {
        const missing = rubricsFor(p, level).map(r => ({ name: r.name, count: scores[r.id].filter(v => v === null).length })).filter(m => m.count);
        return { data: null, error: null, incomplete: { missing, count: missing.reduce((a, m) => a + m.count, 0) }, scores };
      }
      const computed = calculate(scores, p, level);
      return { data: { ...computed, scores, target: computed.result, exact: true, manual: true }, error: null };
    }
    try { return { data: distribute(student[`p${p}`], p, student.id, level), error: null }; }
    catch (e) { return { data: null, error: e.message }; }
  });
}
// The source sheets display performance grades with number format "0".
export const displayed = result => round(result);
export function isAccepted(student, result, performance, policy = 'rounded') {
  return Boolean(result && (result.exact || (policy === 'rounded' && displayed(result.result) === result.target) || student[`accepted${performance}`] === result.result));
}
// The lowest grade the scales can produce (every criterion at its lowest level).
export const minimumGrade = (performance, level = DEFAULT_LEVEL) => calculate(Object.fromEntries(rubricsFor(performance, level).map(r => [r.id, r.criteria.map(c => c.points[0])])), performance, level).result;
export function gradeStatus(student, entry, performance, level = DEFAULT_LEVEL) {
  if (entry.error) return { kind: 'error', message: entry.error };
  if (entry.incomplete) return { kind: 'incomplete', ...entry.incomplete };
  const d = entry.data;
  if (!d) return { kind: 'empty' };
  if (d.manual) return { kind: 'manual', result: d.result };
  if (d.exact) return { kind: 'exact', result: d.result };
  if (displayed(d.result) === d.target) return { kind: 'rounded', result: d.result };
  if (student[`accepted${performance}`] === d.result) return { kind: 'accepted', result: d.result, target: d.target };
  const min = minimumGrade(performance, level);
  return { kind: 'pending', result: d.result, target: d.target, belowMin: d.target < min, min };
}
export function parseDelimited(text) {
  const first = text.trim().split(/\r?\n/)[0] || '';
  const delimiter = first.includes('\t') ? '\t' : first.includes(';') ? ';' : ',';
  const rows = []; let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { if (quoted && text[i + 1] === '"') { field += '"'; i++; } else quoted = !quoted; }
    else if (c === delimiter && !quoted) { row.push(field.trim()); field = ''; }
    else if ((c === '\n' || c === '\r') && !quoted) { if (c === '\r' && text[i+1] === '\n') i++; row.push(field.trim()); if (row.some(Boolean)) rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (quoted) throw new Error('Kapatılmamış tırnak işareti var.');
  row.push(field.trim()); if (row.some(Boolean)) rows.push(row);
  return rows;
}
export function studentsFromRows(rows) {
  const norm = text => String(text || '').toLocaleLowerCase('tr-TR').replace(/[\s._]/g, '');
  const headerIndex = rows.findIndex(row => row.some(c => /ad.*soyad|öğrencininadı|adsoyad/.test(norm(c))));
  let columns = { no: 0, name: 1, p1: 2, p2: 3 }, data = rows;
  if (headerIndex >= 0) {
    const h = rows[headerIndex].map(norm);
    columns = {
      no: h.findIndex(c => /öğrencino|okulno|numara/.test(c) || c === 'no'),
      name: h.findIndex(c => /ad.*soyad|öğrencininadı|adsoyad/.test(c)),
      p1: h.findIndex(c => /1.*performans|performans1/.test(c)),
      p2: h.findIndex(c => /2.*performans|performans2/.test(c)),
    };
    data = rows.slice(headerIndex + 1);
  }
  const students = data.filter(row => String(row[columns.name] || '').trim()).map((row, i) => {
    const student = { id: globalThis.crypto?.randomUUID?.() ?? `s-${Date.now()}-${i}`, no: String(row[columns.no] ?? '').trim(), name: String(row[columns.name] ?? '').trim(), p1: String(row[columns.p1] ?? '').trim(), p2: String(row[columns.p2] ?? '').trim() };
    for (const key of ['p1', 'p2']) try { parseGrade(student[key]); } catch { throw new Error(`${i + 1}. öğrenci: ${key === 'p1' ? '1.' : '2.'} performans notu geçersiz.`); }
    if (student.name.length > 150 || student.no.length > 30) throw new Error('Öğrenci adı veya numarası çok uzun.');
    return student;
  });
  if (!students.length) throw new Error('Öğrenci bulunamadı. No ve Ad Soyad sütunlarını kontrol edin.');
  if (students.length > 500) throw new Error('Bir çalışma en fazla 500 öğrenci içerebilir.');
  const numbers = students.map(s => s.no).filter(Boolean);
  if (new Set(numbers).size !== numbers.length) throw new Error('Listede tekrar eden öğrenci numaraları var.');
  return students;
}

// e-Okul "Not Girişi" table: after the number and the name come 1.–6. Sınav, then these
// columns, the average ("Puanı") and the "Öğrenci Not Bilgisi" link.
export const EOKUL_COLUMNS = ['1. Perf.', '2. Perf.', '3. Perf.', '1. Uyg.', '2. Uyg.', '3. Uyg.', 'Proje', 'Muaf'];
const trimEnd = list => { const out = [...list]; while (out.length && !out.at(-1)) out.pop(); return out; };
function checkEokul(students) {
  if (!students.length) throw new Error('Listede öğrenci bulunamadı. e-Okul’daki öğrenci satırlarını numara ve adlarıyla birlikte kopyalayın.');
  if (students.length > 500) throw new Error('Bir sınıfta en fazla 500 öğrenci olabilir.');
  const numbers = students.map(s => s.no);
  const repeated = numbers.find((n, i) => numbers.indexOf(n) !== i);
  if (repeated) throw new Error(`${repeated} numarası listede birden fazla kez geçiyor.`);
  for (const s of students) if (s.name.length > 150) throw new Error('Öğrenci adı çok uzun.');
}
// Plain-text copy of the table. A student row starts with "No<TAB>AD SOYAD". In Türk Dili ve
// Edebiyatı every exam is a small table of its own: a "Y D K Ort." line and a line of its
// values, both skipped. The other cells of the row follow on one line ending with
// "Öğrenci Not Bilgisi". The copy collapses empty cells at the start of that line into a
// single tab, so these lines are aligned on their last cell, the average ("Puanı").
// One-line "No, Ad, notlar" rows also work.
export function parseEokul(text) {
  const students = [], skipped = [];
  const cellsOf = line => line.split('\t').map(c => c.replace(/\u00a0/g, ' ').trim());
  const isInfo = c => /not\s*bilgisi/i.test(c);
  const isDetailHeader = cells => cells.some(Boolean) && cells.filter(Boolean).every(c => /^\p{L}{1,4}\.?$/u.test(c));
  let current = null;
  for (const raw of String(text || '').replace(/\r/g, '').split('\n')) {
    const cells = cellsOf(raw);
    if (!cells.some(Boolean)) continue;
    // The values of an exam's "Y D K Ort." table ("57 G 50 45" is not a student named G).
    if (current?.detail) { current.detail = false; continue; }
    if (/^\d{1,9}$/.test(cells[0]) && /\p{L}{2,}/u.test(cells[1] || '') && !isInfo(cells[1])) {
      const rest = cells.slice(2);
      current = { no: cells[0], name: cells[1].replace(/\s+/g, ' '), line: rest.some(isInfo) ? rest.slice(0, rest.findIndex(isInfo)) : rest, info: rest.some(isInfo), detail: false };
      students.push(current); continue;
    }
    if (!current) continue;
    if (current.info) { skipped.push(raw); continue; }
    if (cells.some(isInfo)) { current.line = cells.slice(0, cells.findIndex(isInfo)); current.info = true; continue; }
    if (isDetailHeader(cells)) { current.detail = true; continue; }
    if (!current.line.some(Boolean)) current.line = cells; else skipped.push(raw);
  }
  const width = Math.max(0, ...students.filter(s => s.info).map(s => s.line.length));
  const list = students.map(({ no, name, line, info }) => {
    if (!info) return { no, name, grades: trimEnd(line), average: '' };
    const aligned = [...Array(Math.max(0, width - line.length)).fill(''), ...line];
    return { no, name, grades: trimEnd(aligned.slice(0, -1)), average: aligned.at(-1) || '' };
  });
  checkEokul(list);
  // The full e-Okul row is known: name its columns.
  const labels = students.every(s => s.info) && width === EOKUL_COLUMNS.length + 1 ? EOKUL_COLUMNS : null;
  return { students: list, columns: Math.max(0, ...list.map(s => s.grades.length)), labels, skipped };
}
// The copy's HTML table, where every cell keeps its column. rows: the table rows, each a list of
// its own cells ({ text, key }); key is e-Okul's field name when its element id survived the copy
// (SZL1 = 1. Perf.). Columns are named by these keys or by the table's header row; without
// either, null (the plain-text copy is read instead).
const KEY_LABELS = { SZL1: '1. Perf.', SZL2: '2. Perf.', SZL3: '3. Perf.', SZL4: '1. Uyg.', SZL5: '2. Uyg.', SZL6: '3. Uyg.', TPU: 'Proje' };
const headerLabel = text => String(text || '').replace(/\s+/g, ' ').trim().replace(/^(\d)\.\s*/, '$1. ');
export function eokulFromCells(rows) {
  const isStudent = r => /^\d{1,9}$/.test(r[0]?.text.trim() || '') && /\p{L}{2,}/u.test(r[1]?.text || '');
  const students = rows.filter(isStudent);
  if (!students.length) return null;
  const header = rows.find(r => r.some(c => /ad[ıi]\s*soyad/i.test(c.text)));
  const labelAt = i => KEY_LABELS[students[0][i]?.key] || (header?.[i] ? headerLabel(header[i].text) : '');
  const cols = students[0].map((_, i) => i).filter(i => i > 1 && /^(\d\. (Perf|Uyg)\.?|Proje)$/i.test(labelAt(i)));
  if (!cols.length) return null;
  const list = students.map(r => ({ no: r[0].text.trim(), name: r[1].text.replace(/\s+/g, ' ').trim(), grades: trimEnd(cols.map(i => r[i]?.text.trim() || '')), average: '' }));
  checkEokul(list);
  return { students: list, columns: cols.length, labels: cols.map(labelAt), skipped: [] };
}
