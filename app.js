import { LEVELS, LEVEL_IDS, DEFAULT_LEVEL, levelOf, isLevel, levelIndex, pointsText } from './levels.js';
import * as core from './core.js';
import { format, displayed, parseDelimited, parseGrade, studentsFromRows, validShape, criterionValue, parseEokul, eokulFromCells } from './core.js';
import { buildReportHTML, reportIssues } from './reports.js';
import { reportModels } from './layout.js';
import { createWorkbook, importWorkbook } from './xlsx.js';

const $ = id => document.getElementById(id);
export const escapeHTML = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const esc = escapeHTML;
const KEY = 'olcek-v2', OLD_KEY = 'olcek-workspace-v1', EOKUL_KEY = 'olcek-eokul-columns-v2', MAX_STUDENTS = 500, MAX_CLASSES = 60;
const uid = () => globalThis.crypto?.randomUUID?.() ?? `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
const today = () => new Date().toLocaleDateString('sv-SE');
const schoolYear = () => { const d = new Date(), y = d.getFullYear(); return d.getMonth() >= 7 ? `${y}–${y + 1}` : `${y - 1}–${y}`; };
const blankStudent = () => ({ id: uid(), no: '', name: '', p1: '', p2: '' });
const newClass = (name = '', level = DEFAULT_LEVEL) => ({ id: uid(), name, level, book1: '', book2: '', students: [] });
const isBlank = s => ![s.no, s.name, s.p1, s.p2].some(v => String(v).trim()) && !s.manual1 && !s.manual2;
const FIELDS = ['no', 'name', 'p1', 'p2'];

// ---------- Workspace (several classes, shared teacher details) ----------
const text = (v, max, fallback = '') => typeof v === 'string' && v.length <= max ? v : fallback;
function cleanStudent(s, level) {
  if (!s || FIELDS.some(k => typeof s[k] !== 'string')) throw new Error('Yedekteki öğrenci alanları geçersiz.');
  if (s.no.length > 30 || s.name.length > 150 || s.p1.length > 6 || s.p2.length > 6) throw new Error('Yedekteki öğrenci alanları çok uzun.');
  const student = { id: text(s.id, 100) || uid(), no: s.no, name: s.name, p1: s.p1, p2: s.p2 };
  for (const p of [1, 2]) {
    if (typeof s[`accepted${p}`] === 'number') student[`accepted${p}`] = s[`accepted${p}`];
    if (validShape(s[`manual${p}`], p, level)) student[`manual${p}`] = Object.fromEntries(core.rubricsFor(p, level).map(r => [r.id, [...s[`manual${p}`][r.id]]]));
  }
  return student;
}
function cleanStudents(list, level) {
  if (!Array.isArray(list) || list.length > MAX_STUDENTS) throw new Error('Yedekteki öğrenci listesi geçersiz.');
  const students = list.map(s => cleanStudent(s, level)).filter(s => !isBlank(s));
  if (new Set(students.map(s => s.id)).size !== students.length) throw new Error('Yedekte yinelenen öğrenci kayıtları var.');
  return students;
}
const cleanProfile = p => ({ school: text(p.school, 200), teacher: text(p.teacher, 120), year: text(p.year, 20) || schoolYear(), date: text(p.date, 10) || today() });
export function parseWorkspace(saved) {
  if (saved?.version === 1 && saved.meta && Array.isArray(saved.students)) {
    const m = saved.meta, c = newClass(text(m.className, 40));
    Object.assign(c, { book1: text(m.book1, 200), book2: text(m.book2, 200), students: cleanStudents(saved.students, DEFAULT_LEVEL) });
    return { version: 2, profile: cleanProfile(m), activeId: c.id, classes: [c] };
  }
  if (saved?.version !== 2 || !Array.isArray(saved.classes) || !saved.classes.length || saved.classes.length > MAX_CLASSES) throw new Error('Bu dosya geçerli bir Ölçek yedeği değil.');
  // Backups made before grade levels existed hold 9th grade classes.
  const classes = saved.classes.map(c => { const level = isLevel(c?.level) ? Number(c.level) : DEFAULT_LEVEL; return { id: text(c?.id, 100) || uid(), name: text(c?.name, 40), level, book1: text(c?.book1, 200), book2: text(c?.book2, 200), students: cleanStudents(c?.students, level) }; });
  if (new Set(classes.map(c => c.id)).size !== classes.length) throw new Error('Yedekte yinelenen sınıf kayıtları var.');
  return { version: 2, profile: cleanProfile(saved.profile || {}), activeId: classes.some(c => c.id === saved.activeId) ? saved.activeId : classes[0].id, classes };
}
// Several teachers may use the same computer one after another: every page load
// starts empty and nothing is kept in the browser. Earlier saved work is removed.
function loadWorkspace() {
  // Also the keys of the earlier versions published at mesutpeker.com/olcek.
  for (const key of [KEY, OLD_KEY, 'olcek_app_data_v2', 'olcek_app_data_v1', 'olcek-eokul-columns']) { try { localStorage.removeItem(key); sessionStorage.removeItem(key); } catch {} }
  const c = newClass();
  return { version: 2, profile: cleanProfile({}), activeId: c.id, classes: [c] };
}

let ws = loadWorkspace();
let evaluations = [], sheet = 'grades', drawerIndex = -1, sortState = null, step = 1;
const cls = () => ws.classes.find(c => c.id === ws.activeId) || ws.classes[0];
// Shown wherever the class is named; a new work session starts without a class name.
const classLabel = (c = cls()) => c.name.trim() || (ws.classes.filter(x => !x.name.trim()).length > 1 ? `Adsız sınıf ${ws.classes.indexOf(c) + 1}` : 'Sınıf adı girilmedi');
const students = () => cls().students;
// The active class's grade level decides its scales and how grades are computed.
const lvl = () => cls().level;
const level = () => levelOf(lvl());
const rubricsFor = p => core.rubricsFor(p, lvl());
const emptyScores = p => core.emptyScores(p, lvl());
const evaluateStudent = s => core.evaluateStudent(s, lvl());
const gradeStatus = (s, entry, p) => core.gradeStatus(s, entry, p, lvl());
// What a scale adds to its performance grade: points (contribution) or its 100-point equivalent.
const partOf = (d, p, j) => format(d[level().performances[p].column][j]);
const partHead = r => level().performances[r.performance].column === 'contributions' ? `Katkı<small>%${r.weight}</small>` : `100’lük<small>%${r.weight}</small>`;
const reportState = () => { const c = cls(); return { meta: { ...ws.profile, className: c.name.trim(), book1: c.book1, book2: c.book2 }, level: c.level, students: c.students, policy: 'rounded' }; };
const evaluateAll = () => { evaluations = students().map(evaluateStudent); };
const indexOf = id => students().findIndex(s => s.id === id);
const rubricById = id => level().rubrics.find(r => r.id === id);
const body = $('sheet-body');

const hasWork = () => ws.classes.some(c => c.students.some(s => !isBlank(s)));
// Nothing is stored; refresh the parts that summarise the work.
function save() { renderSteps(); }

// ---------- Backup status: the work is lost when the page closes, so show whether it is backed up ----------
let backupState = null, backupTime = '';
const workJSON = () => JSON.stringify({ profile: ws.profile, classes: ws.classes });
function renderBackup() {
  const button = $('backup-top'), work = hasWork();
  button.hidden = !work;
  if (work) {
    const saved = backupState === workJSON();
    button.classList.toggle('saved', saved);
    button.innerHTML = saved ? `✓ Yedek güncel${backupTime ? ` · ${backupTime}` : ''}` : `<span>${backupState ? 'Son yedekten sonra değişiklik var' : 'Yedek alınmadı'}</span><b>Yedek indir</b>`;
    button.title = 'Bütün sınıfları içeren yedek dosyasını indirir; 1. adımdaki “yedek dosyasını açın” bağlantısıyla geri yüklenir.';
  }
  $('topbar').hidden = $('class-picker').hidden && button.hidden;
}
function downloadBackup() {
  download(new Blob([JSON.stringify(ws, null, 2)], { type: 'application/json' }), `olcek-yedek-${today()}.json`);
  backupState = workJSON(); backupTime = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  renderBackup(); toast('Yedek indirildi. Devam etmek için 1. adımdaki “yedek dosyasını açın” bağlantısını kullanın.');
}

// ---------- Toast with undo ----------
function toast(message, action) {
  const el = $('toast');
  // Modal dialogs live in the top layer; keep the toast above them.
  const host = document.querySelector('dialog[open]') || document.body;
  if (el.parentElement !== host) host.appendChild(el);
  el.innerHTML = `<span>${esc(message)}</span>${action ? `<button>${esc(action.label)}</button>` : ''}`;
  if (action) el.querySelector('button').onclick = () => { el.hidden = true; action.run(); };
  el.hidden = false; clearTimeout(toast.timer); toast.timer = setTimeout(() => { el.hidden = true; }, action ? 7000 : 4500);
}
const snapshot = () => { const id = ws.activeId, list = structuredClone(students()); return () => { const c = ws.classes.find(c => c.id === id); if (!c) return; c.students = list; ws.activeId = id; renderAll(); save(); }; };
const undoable = (message, restore) => toast(message, { label: 'Geri al', run: restore });

// ---------- Status of a performance grade ----------
function statusHTML(s, entry, p) {
  const st = gradeStatus(s, entry, p);
  switch (st.kind) {
    case 'error': return `<span class="chip bad" title="${esc(st.message)}">Geçersiz not</span>`;
    case 'incomplete': return `<span class="chip warn" title="${esc(st.missing.map(m => `${m.name}: ${m.count} boş`).join(' · '))}">${st.count} kriter boş</span>`;
    case 'exact': return `<span class="chip ok" title="Excel’de aynı not çıkar">✓</span>`;
    case 'rounded': return `<span class="chip ok" title="Excel hesabı ${format(st.result)}; çizelgede ${displayed(st.result)} görünür">✓ <small>${format(st.result)}</small></span>`;
    case 'manual': return `<span class="chip manual" title="Not, girilen kriter puanlarından hesaplandı">✎ Kriterlerden</span>`;
    case 'accepted': return `<span class="chip soft" title="Girilen ${format(st.target)}; çıktıya ${format(st.result)} yazılacak (onaylandı). Değiştirmek için notu yeniden yazın.">Çıktıda ${format(st.result)} ✓</span>`;
    case 'pending': return `<button class="chip warn" data-accept="${p}" title="${esc(`${st.belowMin ? `Ölçeklerle en düşük ${format(st.min)} üretilebilir; görevi yapmayan öğrencinin notunu boş bırakın.` : `Girilen ${format(st.target)} ölçeklerle tam üretilemiyor.`} Onaylarsanız çıktıya ${format(st.result)} yazılır.`)}">Çıktıda ${format(st.result)} · Onayla</button>`;
    default: return '';
  }
}
const needsWork = kind => ['pending', 'error', 'incomplete'].includes(kind);

// ---------- Steps ----------
const STEPS = ['Sınıf bilgileri', 'Öğrenci listesi', 'Notlar ve kriterler', 'Yazdır / Excel'];
function renderSteps() {
  const issues = issueList(), p = ws.profile;
  const listed = students().map((s, i) => [s, i]).filter(([s]) => !isBlank(s));
  const missing = [!cls().name.trim() && 'sınıf adı', !p.school.trim() && 'okul adı', !p.teacher.trim() && 'öğretmen adı'].filter(Boolean);
  const graded = listed.filter(([s, i]) => [1, 2].some(q => evaluations[i]?.[q - 1]?.data) && ![1, 2].some(q => needsWork(gradeStatus(s, evaluations[i][q - 1], q).kind))).length;
  const mismatch = levelMismatch(), ready = graded && !issues.length && !blocked();
  const info = [
    { text: missing.length ? `Eksik: ${missing.join(', ')}` : mismatch ? 'Sınıf adı ile düzey uyuşmuyor' : `${level().name} · ${cls().name.trim()} · ${p.school}`, state: missing.length ? 'todo' : mismatch ? 'warn' : 'done' },
    { text: listed.length ? `${listed.length} öğrenci` : 'Liste boş', state: listed.length ? 'done' : 'todo' },
    { text: !listed.length ? 'Önce öğrenci ekleyin' : issues.length ? `${issues.length} madde kontrol bekliyor` : graded ? `${graded} öğrenci hazır` : 'Notları girin', state: !listed.length ? 'idle' : issues.length ? 'warn' : graded ? 'done' : 'todo' },
    { text: !graded ? 'Notlardan sonra' : ready ? 'Hazır' : 'Önce uyarıları giderin', state: ready ? 'done' : 'idle' },
  ];
  $('stepper').innerHTML = STEPS.map((title, i) => `<li><button class="step ${info[i].state}${step === i + 1 ? ' current' : ''}" data-step="${i + 1}" title="${esc(`${title}: ${info[i].text}`)}" ${step === i + 1 ? 'aria-current="step"' : ''}><span class="step-n">${info[i].state === 'done' && step !== i + 1 ? '✓' : i + 1}</span><span class="step-t"><b>${title}</b><small>${esc(info[i].text)}</small></span></button></li>`).join('');
  $('level-warn').textContent = mismatch; $('level-warn').hidden = !mismatch;
  renderBackup();
  $('step-prev').hidden = step === 1;
  $('step-next').hidden = step === STEPS.length;
  $('step-next').textContent = step < STEPS.length ? `İleri: ${STEPS[step]} →` : '';
}
function showStep(n) {
  step = Math.min(STEPS.length, Math.max(1, n));
  document.querySelectorAll('[data-panel]').forEach(panel => { panel.hidden = Number(panel.dataset.panel) !== step; });
  if (step === 1) fillInfo();
  if (step === 2) { renderRoster(); renderEokulNote(); }
  if (step === 3) { renderPicks(); renderSheet(); }
  if (step === 4) renderOutput();
  renderSteps();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
$('stepper').onclick = event => { const n = event.target.closest('[data-step]')?.dataset.step; if (n) showStep(Number(n)); };
$('step-prev').onclick = () => showStep(step - 1);
$('step-next').onclick = () => showStep(step + 1);

// ---------- Sheet choice: grades table or one of the seven scales (drop-down menus) ----------
function renderPicks() {
  for (const p of [1, 2]) {
    const select = $(`pick-p${p}`), current = rubricById(sheet);
    select.innerHTML = `<option value="">${p}. performans çizelgesi seçin</option>` + rubricsFor(p).map(r => `<option value="${r.id}">${esc(r.name)} · ${r.criteria.length} kriter</option>`).join('');
    select.value = current?.performance === p ? current.id : '';
    select.closest('.pick').classList.toggle('active', current?.performance === p);
  }
  $('view-grades').setAttribute('aria-pressed', sheet === 'grades');
  $('add-row').hidden = sheet !== 'grades';
}
for (const p of [1, 2]) $(`pick-p${p}`).onchange = event => showSheet(event.target.value || 'grades');
$('view-grades').onclick = () => showSheet('grades');
function showSheet(id) { sheet = id; renderPicks(); renderSheet(); }

function renderSheet() {
  const r = rubricById(sheet);
  body.classList.toggle('is-rubric', Boolean(r));
  if (!r) {
    $('sheet-title').textContent = `${classLabel()} · Performans notları`;
    $('sheet-desc').textContent = 'Her öğrencinin 1. ve 2. performans notunu yazın. Satırdaki “Kriterler” bağlantısı öğrencinin bütün kriter puanlarını açar.';
    renderGrades();
  } else {
    const share = `%${r.weight}’${r.weight === 25 ? 'i' : 'ü'}`, scaled = level().performances[r.performance].column === 'normalized';
    const part = `${r.performance}. performansın ${share}${scaled ? ' (100’lük karşılığı)' : ''}`;
    $('sheet-title').textContent = `${classLabel()} · ${r.name}`;
    // Point ranges per level (11th grade) differ between 16- and 18-point criteria; list each set once.
    const bandSets = [...new Map(r.criteria.filter(c => c.ranges).map(c => [JSON.stringify(c.ranges), c])).values()];
    const points = bandSets.length ? `düzey aralıkları ${bandSets.map(c => `${c.points.at(-1)} puanlık ölçütlerde ${c.ranges.map(([a, b]) => `${a}–${b}`).join(' · ')}`).join('; ')}` : `geçerli puanlar ${[...new Set(r.criteria.map(c => pointsText(c)))].join(' / ')}`;
    $('sheet-desc').textContent = `${r.criteria.length} kriter · ${points} · toplam ${r.min}–${r.max} · ${part}. Gri puanlar nottan otomatik dağıtıldı; bir puanı değiştirdiğinizde not kriterlerden hesaplanır.`;
    renderRubric(r);
  }
  renderFoot();
}
function renderFoot() {
  const avg = p => {
    const v = [];
    students().forEach((s, i) => { const st = gradeStatus(s, evaluations[i][p - 1], p); if (s.name.trim() && st.result !== undefined && !needsWork(st.kind)) v.push(displayed(st.result)); });
    return v.length ? format(Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10) : '—';
  };
  const r = rubricById(sheet);
  const legend = r
    ? `<span><span class="sw auto"></span> Nottan otomatik dağıtıldı</span><span><span class="sw man"></span> Elle girildi</span><span><span class="sw empty"></span> Boş</span>${r.criteria.some(c => c.ranges) ? r.levels.map((name, m) => `<span><span class="sw lvl" data-level="${m}"></span> ${esc(name)}</span>`).join('') : ''}<span class="hint-k">Rakam yazınca sonraki kritere geçer · Excel’den blok yapıştırılabilir</span>`
    : '<span><span class="chip ok">✓</span> Excel aynı notu verir</span><span><span class="chip manual">✎ Kriterlerden</span> kriterlerden hesaplandı (↺ notu yazmaya döner)</span><span class="hint-k">Excel’den sütun yapıştırılabilir · <kbd>Enter</kbd> alt satıra geçer</span>';
  $('sheet-foot').innerHTML = `<div class="legend">${legend}</div><div class="avgs">Sınıf ortalaması <b class="p1">1. P: ${avg(1)}</b><b class="p2">2. P: ${avg(2)}</b></div>`;
}

// ---------- Grade table ----------
function gradeRow(s, i) {
  const label = { no: 'öğrenci numarası', name: 'adı ve soyadı', p1: '1. performans notu', p2: '2. performans notu' };
  const input = k => `<input data-field="${k}" value="${esc(s[k])}" aria-label="${i + 1}. satır ${label[k]}" ${k === 'no' ? 'maxlength="30" inputmode="numeric" placeholder="No"' : k === 'name' ? 'maxlength="150" placeholder="Adı ve soyadı"' : 'maxlength="6" inputmode="decimal" placeholder="—" autocomplete="off"'}>`;
  return `<tr data-id="${esc(s.id)}"><td class="c-idx">${i + 1}</td><td class="c-no">${input('no')}</td><td class="c-name">${input('name')}</td>${[1, 2].map(p => `<td class="c-grade p${p}" data-label="${p}. Performans"><div class="grade-cell">${input(`p${p}`)}<span class="status" data-status="${p}"></span></div></td>`).join('')}<td class="c-act"><button class="btn link" data-open title="Öğrencinin yedi ölçekteki bütün kriter puanlarını açar">Kriterler</button><button class="btn icon subtle" data-remove aria-label="${i + 1}. satırı sil" title="Sil">×</button></td></tr>`;
}
const emptyState = () => `<div class="empty-state"><h2>${cls().name.trim() ? `${esc(cls().name.trim())} sınıfında henüz öğrenci yok` : 'Henüz öğrenci yok'}</h2><p>Önce 2. adımda öğrenci listesini e-Okul’dan aktarın.</p><div><button class="btn primary" data-empty="eokul">← Öğrenci listesine git</button><button class="btn" data-empty="add">Tek tek ekle</button></div></div>`;
function renderGrades() {
  const list = students();
  body.innerHTML = list.length ? `<table class="grid grades"><thead><tr><th class="c-idx">#</th><th class="c-no"><button class="sort" data-sort="no">No</button></th><th class="c-name"><button class="sort" data-sort="name">Adı ve soyadı</button></th><th class="c-grade p1">1. Performans<small>Konuşma · Yazma</small></th><th class="c-grade p2">2. Performans<small>Kitap okuma · Gözlem</small></th><th class="c-act"><span class="sr-only">İşlemler</span></th></tr></thead><tbody id="rows">${list.map(gradeRow).join('')}</tbody></table>` : emptyState();
  list.forEach((_, i) => updateRow(i));
  markDuplicates();
}
const rowOf = (container, s) => s && document.querySelector(`#${container} tr[data-id="${CSS.escape(s.id)}"]`);
function updateRow(i) {
  const s = students()[i], row = rowOf('rows', s);
  if (!row) return;
  for (const p of [1, 2]) {
    const input = row.querySelector(`[data-field="p${p}"]`), st = gradeStatus(s, evaluations[i][p - 1], p);
    if (document.activeElement !== input && input.value !== s[`p${p}`]) input.value = s[`p${p}`];
    input.setAttribute('aria-invalid', st.kind === 'error');
    // A grade computed from typed criterion scores cannot be overwritten by a stray key:
    // the ↺ button beside it returns to typing the grade (undoable).
    const manual = Boolean(s[`manual${p}`]);
    input.readOnly = manual;
    input.title = manual ? 'Bu not kriter puanlarından hesaplanıyor. Notu kendiniz yazmak için yanındaki ↺ düğmesine basın.' : '';
    input.classList.toggle('manual', st.kind === 'manual' || st.kind === 'incomplete');
    input.placeholder = st.kind === 'incomplete' ? '…' : '—';
    row.querySelector(`[data-status="${p}"]`).innerHTML = statusHTML(s, evaluations[i][p - 1], p) + (manual ? `<button class="btn icon subtle reset" data-reset-grade="${p}" title="Kriter puanlarını silip notu kendiniz yazın (geri alınabilir)" aria-label="${p}. performans: kriterleri silip notu yaz">↺</button>` : '');
  }
  row.querySelector('[data-field="name"]').setAttribute('aria-invalid', Boolean(!s.name.trim() && !isBlank(s)));
}
// Number inputs of the grade table and of the roster, one per student in list order.
function markDuplicates(selector = '#rows [data-field="no"]') {
  const counts = new Map();
  for (const s of students()) { const n = s.no.trim(); if (n) counts.set(n, (counts.get(n) || 0) + 1); }
  document.querySelectorAll(selector).forEach((input, i) => {
    const n = students()[i]?.no.trim(), dup = Boolean(n && counts.get(n) > 1);
    input.setAttribute('aria-invalid', dup); input.title = dup ? 'Bu numara listede birden fazla kez var.' : '';
  });
}
function renderClassSelect() {
  $('class-select').innerHTML = ws.classes.map(c => `<option value="${esc(c.id)}">${esc(classLabel(c))} · ${levelOf(c.level).name} · ${c.students.filter(s => s.name.trim()).length} öğrenci</option>`).join('');
  $('class-select').value = cls().id;
  $('class-picker').hidden = ws.classes.length < 2;
  $('delete-class').hidden = ws.classes.length < 2;
  $('new-class').disabled = ws.classes.length >= MAX_CLASSES;
  $('topbar').hidden = $('class-picker').hidden && $('backup-top').hidden;
}
function renderAll() {
  evaluateAll(); renderClassSelect();
  if (step === 1) fillInfo();
  if (step === 2) { renderRoster(); renderEokulNote(); }
  if (step === 3) { renderPicks(); renderSheet(); }
  if (step === 4) renderOutput();
  renderSteps();
  if ($('student-dialog').open) { if (drawerIndex < students().length) renderDrawer(); else $('student-dialog').close(); }
}
// Refresh after one student changed, without rebuilding the inputs being typed in.
function changed(i) {
  evaluations[i] = evaluateStudent(students()[i]);
  if (rubricById(sheet)) updateRubricRow(i); else updateRow(i);
  renderSteps(); if (step === 3) renderFoot(); renderClassSelect();
  if ($('student-dialog').open && drawerIndex === i) renderDrawer();
}
function focusCell(i, field) {
  const row = rowOf(rubricById(sheet) ? 'rubric-rows' : 'rows', students()[i]), input = row?.querySelector(`[data-field="${field}"]`);
  if (input) { input.focus(); input.select?.(); input.scrollIntoView({ block: 'center' }); }
}
function goTo(issue) {
  sheet = issue.rubric || 'grades'; showStep(3);
  focusCell(issue.i, issue.rubric ? `k${issue.k}` : issue.field);
}
function addRow(focusField = 'no') {
  if (students().length >= MAX_STUDENTS) return toast(`Bir sınıfta en fazla ${MAX_STUDENTS} öğrenci olabilir.`);
  sheet = 'grades';
  students().push(blankStudent()); if (step !== 3) showStep(3); renderAll(); focusCell(students().length - 1, focusField);
}
// Puts a performance in criterion mode: the grade is computed from the teacher's scores.
function setManual(i, p, scores) {
  const s = students()[i]; s[`manual${p}`] = scores; delete s[`accepted${p}`];
  const entry = evaluateStudent(s)[p - 1];
  s[`p${p}`] = entry.data ? format(entry.data.result) : '';
  changed(i);
}
// The teacher accepts that the output shows the nearest grade the scales can produce.
function acceptGrade(i, p) { students()[i][`accepted${p}`] = evaluations[i][p - 1].data.result; changed(i); }
function clearManual(i, p) {
  const s = students()[i], manual = s[`manual${p}`], grade = s[`p${p}`];
  delete s[`manual${p}`]; renderAll(); save();
  undoable(`${s.name.trim() || 'Öğrenci'}: ${p}. performans kriterleri nota göre otomatik dağıtıldı.`, () => { const k = indexOf(s.id); if (k < 0) return; s[`p${p}`] = grade; setManual(k, p, manual); renderAll(); });
}

body.addEventListener('input', event => {
  const input = event.target, row = input.closest('tr[data-id]'); if (!row) return;
  const i = indexOf(row.dataset.id), s = students()[i];
  if (input.dataset.k !== undefined) return rubricInput(input, i);
  const field = input.dataset.field; if (!field) return;
  s[field] = input.value;
  if (field.startsWith('p')) {
    const p = field.slice(1); delete s[`accepted${p}`];
    if (s[`manual${p}`]) {
      const manual = s[`manual${p}`]; delete s[`manual${p}`];
      undoable(`${p}. performans kriterleri yeni nota göre yeniden dağıtılacak.`, () => { const k = indexOf(s.id); if (k >= 0) { setManual(k, p, manual); renderSheet(); } });
    }
  }
  if (field === 'no') markDuplicates();
  changed(i);
});
body.addEventListener('keydown', event => {
  const input = event.target, row = input.closest?.('tr[data-id]'); if (!row || input.tagName !== 'INPUT') return;
  const rows = [...body.querySelectorAll('tbody tr[data-id]')], r = rows.indexOf(row), field = input.dataset.field;
  const move = to => { const target = rows[to]?.querySelector(`[data-field="${field}"]`); if (target) { event.preventDefault(); target.focus(); target.select(); } };
  if (event.key === 'Enter' || event.key === 'ArrowDown') {
    if (r === rows.length - 1 && event.key === 'Enter' && sheet === 'grades' && !isBlank(students()[indexOf(row.dataset.id)])) { event.preventDefault(); addRow(field); }
    else move(r + 1);
  } else if (event.key === 'ArrowUp') move(r - 1);
  else if (input.dataset.k !== undefined && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    const atEdge = event.key === 'ArrowLeft' ? input.selectionStart === 0 : input.selectionEnd === input.value.length;
    const next = row.querySelector(`[data-k="${Number(input.dataset.k) + (event.key === 'ArrowLeft' ? -1 : 1)}"]`);
    if (atEdge && next) { event.preventDefault(); next.focus(); next.select(); }
  }
});
// As in a spreadsheet, entering a grade or score cell selects its value, so typing
// replaces it (a click would otherwise put the caret beside it: 8 + "5" = "58").
const replacesOnEntry = el => el?.matches?.('input[data-k], input[data-field="p1"], input[data-field="p2"], .lvl-input');
for (const host of [body, $('drawer-body')]) {
  host.addEventListener('mousedown', event => { const input = event.target; if (replacesOnEntry(input) && document.activeElement !== input) input.dataset.clicked = '1'; });
  host.addEventListener('focusin', event => { if (replacesOnEntry(event.target)) event.target.select(); });
  host.addEventListener('mouseup', event => {
    const input = event.target; if (!input.dataset?.clicked) return;
    delete input.dataset.clicked;
    if (input.selectionStart === input.selectionEnd) { event.preventDefault(); input.select(); }
  });
  host.addEventListener('focusout', event => { delete event.target.dataset?.clicked; });
}
body.addEventListener('focusout', event => {
  const input = event.target; if (input.dataset?.k === undefined || input.getAttribute('aria-invalid') !== 'true') return;
  const i = indexOf(input.closest('tr').dataset.id), r = rubricById(sheet), k = Number(input.dataset.k);
  toast(`${r.criteria[k].label}: ${criterionValue(r, k, input.value).error || 'Eksik puan.'} Önceki puan geri getirildi.`);
  updateRubricRow(i, true);
});
body.addEventListener('paste', event => {
  const input = event.target, row = input.closest?.('tr[data-id]'); if (!row) return;
  const raw = event.clipboardData?.getData('text/plain') || '';
  if (!/[\t\n]/.test(raw.trim())) return;
  event.preventDefault();
  let grid = raw.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(line => line.split('\t').map(v => v.trim()));
  if (input.dataset.k !== undefined) return pasteScores(grid, indexOf(row.dataset.id), Number(input.dataset.k));
  if (/not\s*bilgisi/i.test(raw)) return openEokul(raw, event.clipboardData?.getData('text/html') || '');
  if (grid[0].some(v => /soyad|performans|öğrenci\s*no/i.test(v))) grid = grid.slice(1);
  const start = indexOf(row.dataset.id), col = FIELDS.indexOf(input.dataset.field);
  if (start + grid.length > MAX_STUDENTS) return toast(`Bir sınıfta en fazla ${MAX_STUDENTS} öğrenci olabilir.`);
  const restore = snapshot();
  grid.forEach((cells, r) => {
    const s = students()[start + r] || (students().push(blankStudent()), students().at(-1));
    cells.forEach((value, c) => {
      const key = FIELDS[col + c]; if (!key) return;
      s[key] = value.slice(0, key === 'name' ? 150 : key === 'no' ? 30 : 6);
      if (key.startsWith('p')) { delete s[`accepted${key[1]}`]; delete s[`manual${key[1]}`]; }
    });
  });
  renderAll(); save(); undoable(`${grid.length} satır yapıştırıldı.`, restore);
});
body.addEventListener('click', event => {
  const empty = event.target.closest('[data-empty]');
  if (empty) return empty.dataset.empty === 'eokul' ? showStep(2) : addRow();
  const sort = event.target.closest('[data-sort]');
  if (sort) return sortBy(sort.dataset.sort);
  const row = event.target.closest('tr[data-id]'); if (!row) return;
  const i = indexOf(row.dataset.id), s = students()[i];
  if (event.target.closest('[data-remove]')) {
    const restore = snapshot();
    students().splice(i, 1); renderAll(); save();
    if (!isBlank(s)) undoable(`${s.name.trim() || 'Öğrenci'} silindi.`, restore);
  } else if (event.target.closest('[data-open]')) openDrawer(i);
  else if (event.target.closest('[data-reset]')) clearManual(i, rubricById(sheet).performance);
  else if (event.target.closest('[data-accept]')) acceptGrade(i, Number(event.target.closest('[data-accept]').dataset.accept));
  else if (event.target.closest('[data-reset-grade]')) {
    const p = Number(event.target.closest('[data-reset-grade]').dataset.resetGrade);
    clearManual(i, p); focusCell(indexOf(s.id), `p${p}`);
  }
});
function sortBy(key) {
  if (students().length < 2) return;
  const dir = sortState?.key === key && sortState.dir === 1 ? -1 : 1; sortState = { key, dir };
  const restore = snapshot(), collator = new Intl.Collator('tr', { numeric: true, sensitivity: 'base' });
  students().sort((a, b) => (isBlank(a) - isBlank(b)) || dir * collator.compare(a[key].trim(), b[key].trim()));
  renderAll(); save(); undoable(`Liste ${key === 'no' ? 'numaraya' : 'ada'} göre sıralandı.`, restore);
}
$('add-row').onclick = () => addRow();

// ---------- Rubric sheets: criterion scores typed by the teacher ----------
// A student's own entries when present, otherwise the automatic distribution.
function rubricScores(s, i, r) {
  const p = r.performance, manual = s[`manual${p}`];
  if (manual) return { values: manual[r.id], manual: true };
  const d = evaluations[i][p - 1].data;
  return { values: d ? d.scores[r.id] : r.criteria.map(() => null), manual: false };
}
function renderRubric(r) {
  const list = students().map((s, i) => [s, i]).filter(([s]) => !isBlank(s));
  if (!list.length) { body.innerHTML = emptyState(); return; }
  const p = r.performance;
  const heads = r.criteria.map((c, k) => {
    const sub = c.note || (c.descriptions.length ? stripPoints(c.descriptions.at(-1)) : '');
    // Criteria that share a label ("Akıcılık" three times) are told apart by the first words of their description.
    const repeated = r.criteria[k - 1]?.label === c.label || r.criteria[k + 1]?.label === c.label;
    const hint = repeated && c.descriptions.length ? `${stripPoints(c.descriptions[0]).split(/\s+/).slice(0, 4).join(' ')}…` : '';
    const bands = c.ranges ? `<small class="bands">${c.ranges.map(([a, b]) => `${a}–${b}`).join(' · ')}</small>` : `<small>${pointsText(c)}</small>`;
    const levels = c.ranges ? `\nDüzeyler: ${c.ranges.map(([a, b], m) => `${r.levels[m]} ${a}–${b}`).join(' · ')}` : '';
    return `<th class="crit${repeated ? ' repeated' : ''}" title="${esc(`K${k + 1}. ${c.label}${sub ? ` — ${sub}` : ''}\nGeçerli puanlar: ${pointsText(c, ', ')}${levels}`)}"><b>K${k + 1}</b><span>${esc(c.label)}</span>${hint ? `<i>${esc(hint)}</i>` : ''}${bands}</th>`;
  }).join('');
  body.innerHTML = `<div class="rubric-scroll"><table class="grid rubric-grid p${p}"><thead><tr><th class="c-idx">#</th><th class="c-student">Öğrenci</th>${heads}<th class="c-sum">Toplam<small>${r.min}–${r.max}</small></th><th class="c-sum">${partHead(r)}</th><th class="c-perf">${p}. Performans</th><th class="c-act"></th></tr></thead><tbody id="rubric-rows">${list.map(([s, i]) => `<tr data-id="${esc(s.id)}"><td class="c-idx">${i + 1}</td><td class="c-student"><b>${esc(s.name || 'Adsız')}</b><small>${esc(s.no)}</small></td>${r.criteria.map((c, k) => `<td class="sc"><input data-k="${k}" data-field="k${k}" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="${esc(`${s.name} K${k + 1} ${c.label}`)}"></td>`).join('')}<td class="c-sum" data-total></td><td class="c-sum" data-part></td><td class="c-perf" data-perf></td><td class="c-act" data-act></td></tr>`).join('')}</tbody></table></div>`;
  list.forEach(([, i]) => updateRubricRow(i, true));
}
function updateRubricRow(i, values = false) {
  const r = rubricById(sheet), s = students()[i], row = r && rowOf('rubric-rows', s); if (!row) return;
  const p = r.performance, j = rubricsFor(p).indexOf(r), { values: scores, manual } = rubricScores(s, i, r);
  row.querySelectorAll('[data-k]').forEach(input => {
    const k = Number(input.dataset.k), v = scores[k], c = r.criteria[k];
    if (values || document.activeElement !== input) { input.value = v ?? ''; input.removeAttribute('aria-invalid'); }
    input.classList.toggle('auto', !manual); input.classList.toggle('empty', v === null);
    // A score within point ranges (11th grade) shows its level: a coloured mark and the level name.
    if (c.ranges) {
      const m = v === null ? -1 : levelIndex(c, v);
      if (m >= 0) { input.dataset.level = m; input.title = `${r.levels[m]} (${c.ranges[m][0]}–${c.ranges[m][1]} puan)`; } else { delete input.dataset.level; input.title = ''; }
    }
  });
  const missing = scores.filter(v => v === null).length, d = evaluations[i][p - 1].data;
  row.querySelector('[data-total]').innerHTML = missing ? `<span class="muted">${missing} boş</span>` : `<b>${scores.reduce((a, b) => a + b, 0)}</b>`;
  row.querySelector('[data-part]').textContent = d ? partOf(d, p, j) : '—';
  row.querySelector('[data-perf]').innerHTML = `${d ? `<b>${displayed(d.result)}</b>` : ''}${statusHTML(s, evaluations[i][p - 1], p)}`;
  row.querySelector('[data-act]').innerHTML = manual ? '<button class="btn icon subtle reset" data-reset title="Elle girilen kriterleri silip girilen nota göre otomatik dağıt" aria-label="Otomatik dağılıma dön">↺</button>' : '';
}
function setScore(i, r, k, value) {
  const s = students()[i], p = r.performance, d = evaluations[i][p - 1].data;
  const scores = structuredClone(s[`manual${p}`] || d?.scores || emptyScores(p));
  scores[r.id][k] = value; setManual(i, p, scores);
}
function rubricInput(input, i) {
  const r = rubricById(sheet), k = Number(input.dataset.k), typed = input.value.trim();
  const { value, error } = criterionValue(r, k, typed), points = r.criteria[k].points.map(String);
  const prefix = Boolean(typed) && points.some(pt => pt.length > typed.length && pt.startsWith(typed));
  input.setAttribute('aria-invalid', Boolean(error));
  input.classList.toggle('typing', Boolean(error && prefix));
  if (error) return;
  setScore(i, r, k, value);
  // Move on as soon as the typed value cannot grow into another legal level.
  if (value !== null && !prefix) {
    const row = input.closest('tr'), next = row.querySelector(`[data-k="${k + 1}"]`) || row.nextElementSibling?.querySelector('[data-k="0"]');
    if (next) { next.focus(); next.select(); }
  }
}
function pasteScores(grid, start, k0) {
  const r = rubricById(sheet), n = r.criteria.length, p = r.performance;
  // A block copied from the Excel sheet has criteria as rows and students as columns.
  if (grid.length === n - k0 && grid[0].length !== n - k0) grid = grid[0].map((_, c) => grid.map(row => row[c] ?? ''));
  const rows = [...document.querySelectorAll('#rubric-rows tr[data-id]')], first = rows.findIndex(row => row.dataset.id === students()[start].id);
  const restore = snapshot(); let applied = 0, rejected = 0;
  grid.forEach((cells, dr) => {
    const row = rows[first + dr]; if (!row) return;
    const i = indexOf(row.dataset.id), s = students()[i];
    const scores = structuredClone(s[`manual${p}`] || evaluations[i][p - 1].data?.scores || emptyScores(p));
    cells.forEach((v, dc) => { const k = k0 + dc; if (k >= n) return; const res = criterionValue(r, k, v); if (res.error) rejected++; else { scores[r.id][k] = res.value; applied++; } });
    s[`manual${p}`] = scores; delete s[`accepted${p}`];
    const entry = evaluateStudent(s)[p - 1]; s[`p${p}`] = entry.data ? format(entry.data.result) : '';
  });
  renderAll(); save();
  undoable(`${applied} puan yapıştırıldı${rejected ? `, ${rejected} geçersiz değer atlandı` : ''}.`, restore);
}

// ---------- Student drawer ----------
const stripPoints = d => String(d || '').replace(/\(?\s*\d+(?:\s*-\s*\d+)?\s*puan\s*\)?\s*\.?\s*$/i, '').trim();
// Fixed levels are buttons; a criterion scored within point ranges takes a typed number.
function levelControl(r, c, k, v) {
  if (!c.ranges) return c.points.map((pt, m) => `<button class="lvl${pt === v ? ' on' : ''}" data-r="${r.id}" data-k="${k}" data-v="${pt}" aria-pressed="${pt === v}" title="${esc(r.levels[m])}">${pt}</button>`).join('');
  const m = v === null ? -1 : levelIndex(c, v);
  return `<span class="lvl-level">${m < 0 ? esc(c.ranges.map(([a, b]) => `${a}–${b}`).join(' · ')) : `${esc(r.levels[m])} (${c.ranges[m][0]}–${c.ranges[m][1]})`}</span><input class="lvl-input" data-r="${r.id}" data-k="${k}" value="${v ?? ''}" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="${esc(`${c.label}: ${pointsText(c)} arası puan`)}">`;
}
function perfSection(s, i, p) {
  const entry = evaluations[i][p - 1], d = entry.data, title = `${p}. Performans`, sub = level().performances[p].subtitle;
  const manual = s[`manual${p}`], scores = manual || d?.scores;
  const head = `<div class="perf-head p${p}"><div><h3>${title}</h3><p>${sub}</p></div>`;
  if (!scores) return `<section class="perf">${head}</div><div class="perf-empty">${entry.error ? `<p class="bad-text">${esc(entry.error)}</p>` : '<p>Not girilmedi.</p>'}<button class="btn" data-manual-start="${p}">Kriterleri doğrudan puanla</button></div></section>`;
  const result = d ? `<b>${displayed(d.result)}</b>${displayed(d.result) !== d.result ? `<small>Excel hesabı ${format(d.result)}</small>` : ''}` : `<small class="warn-text">${entry.incomplete.count} kriter boş</small>`;
  const mode = manual ? `<span class="chip manual">✎ Kriterlerden hesaplanıyor</span><button class="btn link" data-auto="${p}">Otomatik dağılıma dön</button>` : '<span class="chip">Girilen nota göre dağıtıldı</span>';
  const rubrics = rubricsFor(p).map((r, j) => {
    const vals = scores[r.id], done = vals.every(v => v !== null);
    return `<details class="rubric" data-rubric="${r.id}"><summary><span class="r-name">${esc(r.name)}</span><span class="r-score">${done ? vals.reduce((a, b) => a + b, 0) : '…'} <small>/ ${r.max}</small></span><span class="r-part">${d ? (level().performances[p].column === 'contributions' ? `${partOf(d, p, j)} puan` : `${partOf(d, p, j)} / 100`) : ''}</span></summary>${r.description ? `<p class="r-desc">${esc(r.description)}</p>` : ''}<ol class="criteria">${r.criteria.map((c, k) => {
      const v = vals[k], desc = c.note || (v === null ? '' : stripPoints(c.descriptions[levelIndex(c, v)]));
      return `<li class="${v === null ? 'missing' : ''}"><div class="c-text"><b>${esc(c.label)}</b>${desc ? `<span>${esc(desc)}</span>` : ''}${v === null ? '<span>Puan verilmedi</span>' : ''}</div><div class="levels${c.ranges ? ' ranged' : ''}" role="group" aria-label="${esc(c.label)}">${levelControl(r, c, k, v)}</div></li>`;
    }).join('')}</ol></details>`;
  }).join('');
  return `<section class="perf">${head}<div class="perf-result">${result}</div></div><div class="perf-mode">${mode}</div>${rubrics}</section>`;
}
function renderDrawer() {
  const s = students()[drawerIndex]; if (!s) return;
  const el = $('drawer-body'), top = el.scrollTop, open = [...el.querySelectorAll('details[open]')].map(d => d.dataset.rubric);
  $('drawer-title').textContent = s.name.trim() || 'Adı girilmemiş öğrenci';
  $('drawer-sub').textContent = `${s.no.trim() ? `No ${s.no.trim()} · ` : ''}${classLabel()} · ${drawerIndex + 1}. sıra`;
  $('drawer-prev').disabled = drawerIndex === 0; $('drawer-next').disabled = drawerIndex === students().length - 1;
  el.innerHTML = [1, 2].map(p => perfSection(s, drawerIndex, p)).join('') + '<p class="drawer-note">Bir kriterin puanını değiştirdiğinizde o performansın notu kriterlerden hesaplanır ve not tablosunda kilitlenir. Notu yeniden kendiniz yazmak için “Otomatik dağılıma dön”ü ya da tablodaki ↺ düğmesini kullanın.</p>';
  el.querySelectorAll('details').forEach(d => { if (open.includes(d.dataset.rubric)) d.open = true; });
  el.scrollTop = top;
}
function openDrawer(i) { drawerIndex = i; $('drawer-body').innerHTML = ''; renderDrawer(); if (!$('student-dialog').open) $('student-dialog').showModal(); $('drawer-body').scrollTop = 0; }
$('drawer-body').addEventListener('click', event => {
  const i = drawerIndex, lvl = event.target.closest('.lvl');
  if (lvl) return setScore(i, rubricById(lvl.dataset.r), Number(lvl.dataset.k), Number(lvl.dataset.v));
  const start = event.target.closest('[data-manual-start]');
  if (start) { const p = Number(start.dataset.manualStart); setManual(i, p, emptyScores(p)); return; }
  const auto = event.target.closest('[data-auto]');
  if (auto) clearManual(i, Number(auto.dataset.auto));
});
$('drawer-body').addEventListener('change', event => {
  const input = event.target.closest('.lvl-input'); if (!input) return;
  const r = rubricById(input.dataset.r), k = Number(input.dataset.k), { value, error } = criterionValue(r, k, input.value);
  if (error) { toast(`${r.criteria[k].label}: ${error}`); renderDrawer(); return; }
  setScore(drawerIndex, r, k, value);
});
$('drawer-prev').onclick = () => openDrawer(Math.max(0, drawerIndex - 1));
$('drawer-next').onclick = () => openDrawer(Math.min(students().length - 1, drawerIndex + 1));
$('drawer-close').onclick = () => $('student-dialog').close();
$('student-dialog').addEventListener('close', () => { if (rubricById(sheet)) renderSheet(); });
$('student-dialog').addEventListener('click', event => { if (event.target === $('student-dialog')) $('student-dialog').close(); });
$('student-dialog').addEventListener('keydown', event => {
  if (event.target.closest('input,textarea')) return;
  if (event.key === 'ArrowLeft' && drawerIndex > 0) openDrawer(drawerIndex - 1);
  if (event.key === 'ArrowRight' && drawerIndex < students().length - 1) openDrawer(drawerIndex + 1);
});

// ---------- 2. Student list: e-Okul copy and roster ----------
// A pasted e-Okul list goes into the roster at once: no extra button to press. The pasted
// text stays in the box (the next paste replaces it). The note under the box says what was
// taken, lets the teacher pick other grade columns and drop the students the copy does not
// have; the toast undoes the whole paste.
// lastImport: the paste the note describes, with the list before it so the choices can be redone.
let lastImport = null;
function tableRows(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return [...doc.querySelectorAll('tr')].map(tr => [...tr.cells].map(td => ({
    text: td.textContent.replace(/\s+/g, ' ').trim(),
    key: [...td.querySelectorAll('[id]')].map(el => el.id.match(/lbl(SZL\d|TPU|Y\d)_/)?.[1]).find(Boolean) || '',
  })));
}
// The HTML table keeps every column (e-Okul's plain text drops empty cells), so it is read first.
function readEokul(text, html) {
  if (html && /<tr[\s>]/i.test(html)) { try { const table = eokulFromCells(tableRows(html)); if (table) return table; } catch {} }
  return parseEokul(text);
}
const savedColumns = () => { try { return JSON.parse(localStorage.getItem(EOKUL_KEY)) || {}; } catch { return {}; } };
const usedColumns = parsed => [...Array(parsed.columns).keys()].filter(c => parsed.students.some(s => s.grades[c]));
// e-Okul's own column names decide the choice ("1. Perf." is the 1st performance); without them the last choice is used.
function defaultColumns(parsed) {
  const used = usedColumns(parsed), saved = savedColumns();
  const chosen = p => {
    if (parsed.labels) { const c = parsed.labels.indexOf(`${p}. Perf.`); return used.includes(c) ? String(c) : ''; }
    return saved[p] !== undefined && saved[p] !== '' && used.includes(Number(saved[p])) ? String(saved[p]) : '';
  };
  return { 1: chosen(1), 2: chosen(2) };
}
// The class list after the paste, built from the list before it: a student with the same
// number gets the new name (and grades), the others are added.
function mergeEokul({ parsed, map, before, dropMissing }) {
  const list = structuredClone(before.filter(s => !isBlank(s)));
  const byNo = new Map(list.filter(s => s.no.trim()).map(s => [s.no.trim(), s]));
  const counts = { added: 0, updated: 0, grades: 0, absent: 0, bad: 0 };
  for (const e of parsed.students) {
    let s = byNo.get(e.no);
    if (s) { s.name = e.name; counts.updated++; } else { s = { ...blankStudent(), no: e.no, name: e.name }; list.push(s); byNo.set(e.no, s); counts.added++; }
    for (const p of [1, 2]) {
      if (map[p] === '') continue;
      const value = (e.grades[Number(map[p])] || '').trim(); if (!value) continue;
      // "G": the student did not take part; the grade stays blank.
      if (/^g(irmedi)?$/i.test(value)) { counts.absent++; continue; }
      try { parseGrade(value); s[`p${p}`] = value.slice(0, 6); delete s[`accepted${p}`]; delete s[`manual${p}`]; counts.grades++; } catch { counts.bad++; }
    }
  }
  const copied = new Set(parsed.students.map(e => e.no)), missing = list.filter(s => !copied.has(s.no.trim()));
  return { list: dropMissing ? list.filter(s => copied.has(s.no.trim())) : list, missing: missing.length, ...counts };
}
const importSummary = r => `${r.added} öğrenci eklendi${r.updated ? `, ${r.updated} güncellendi` : ''}${r.grades ? `, ${r.grades} not alındı` : ''}${r.absent ? `, ${r.absent} “G” (girmedi) boş bırakıldı` : ''}${r.bad ? `, ${r.bad} geçersiz not atlandı` : ''}`;
// Puts the paste (with the current choices) into the class; false when it cannot be applied.
function applyEokul() {
  const imp = lastImport; $('eokul-error').textContent = '';
  if (imp.map[1] !== '' && imp.map[1] === imp.map[2]) { $('eokul-error').textContent = 'İki performans için aynı sütun seçilemez.'; return false; }
  const result = mergeEokul(imp);
  if (result.list.length > MAX_STUDENTS) { $('eokul-error').textContent = `Bir sınıfta en fazla ${MAX_STUDENTS} öğrenci olabilir.`; return false; }
  cls().students = result.list; imp.result = result; imp.after = JSON.stringify(result.list);
  renderAll(); renderEokulNote();
  return true;
}
function importEokul(text, html = '') {
  $('eokul-error').textContent = '';
  let parsed;
  try { parsed = readEokul(text, html); } catch (e) { lastImport = null; renderEokulNote(); $('eokul-text').value = text; $('eokul-error').textContent = e.message; return; }
  const restore = snapshot();
  lastImport = { classId: ws.activeId, parsed, map: defaultColumns(parsed), before: structuredClone(students()), dropMissing: false };
  if (!applyEokul()) { lastImport = null; renderEokulNote(); $('eokul-text').value = text; return; }
  $('eokul-text').value = text;
  undoable(`${importSummary(lastImport.result)}.`, () => { lastImport = null; $('eokul-text').value = ''; renderEokulNote(); restore(); });
}
function openEokul(text, html = '') { showStep(2); importEokul(text, html); }
// The note under the box: what the last paste did, the grade columns and the students it lacks.
function renderEokulNote() {
  const imp = lastImport, box = $('eokul-preview');
  if (!imp || imp.classId !== ws.activeId) { box.innerHTML = ''; return; }
  const { parsed, map, result } = imp, used = usedColumns(parsed), labels = parsed.labels;
  const name = c => labels?.[c] || `${c + 1}. not sütunu`, filled = c => parsed.students.filter(s => s.grades[c]).length;
  const sample = c => [...new Set(parsed.students.map(s => s.grades[c]).filter(Boolean))].slice(0, 3).join(', ');
  const select = p => `<label>${p}. performans notu<select data-eokul-p="${p}"><option value="">Aktarma (boş bırak)</option>${used.map(c => `<option value="${c}" ${map[p] === String(c) ? 'selected' : ''}>${esc(name(c))} (örn. ${esc(sample(c))} · ${filled(c)} öğrencide)</option>`).join('')}</select></label>`;
  const none = map[1] === '' && map[2] === '';
  const intro = labels ? 'Not sütunları e-Okul’daki adlarıyla eşleştirildi; gerekirse değiştirin.' : 'Kopyada not sütunları da var. e-Okul’daki sütun sırasına göre hangisinin hangi performans olduğunu seçin; seçim listeye hemen işlenir.';
  const columns = used.length ? `<div class="eokul-map"><p>${intro}</p><div class="form-grid">${select(1)}${select(2)}</div>${none ? '<p class="form-warn">Not sütunu seçilmedi: yalnızca numara ve adlar aktarıldı. Notları da almak için yukarıdan sütunları seçin.</p>' : ''}</div>` : '';
  const missing = !result.missing ? '' : imp.dropMissing
    ? `<div class="eokul-missing"><span>Bu kopyada olmayan ${result.missing} öğrenci listeden çıkarıldı.</span><button class="btn" data-eokul-missing="keep">Geri getir</button></div>`
    : `<div class="eokul-missing"><span>Önceki listede olup bu kopyada olmayan ${result.missing} öğrenci listede duruyor.</span><button class="btn" data-eokul-missing="drop">Listeden çıkar</button></div>`;
  box.innerHTML = `<div class="eokul-found"><b>✓ ${parsed.students.length} öğrenci listeye aktarıldı</b> · ${importSummary(result)}.</div>${columns}${missing}`;
}
// A choice in the note redoes the paste on the list it started from, unless the list has changed since.
function changeEokul(change) {
  if (!lastImport) return;
  if (JSON.stringify(students()) !== lastImport.after) {
    lastImport = null; renderEokulNote();
    return toast('Liste yapıştırmadan sonra değiştiği için bu seçim uygulanamadı. Gerekirse listeyi yeniden yapıştırın.');
  }
  const previous = { map: { ...lastImport.map }, dropMissing: lastImport.dropMissing };
  Object.assign(lastImport, change);
  if (!applyEokul()) { Object.assign(lastImport, previous); renderEokulNote(); return; }
  if (change.map && !lastImport.parsed.labels) try { localStorage.setItem(EOKUL_KEY, JSON.stringify(lastImport.map)); } catch {}
}
$('eokul-preview').addEventListener('change', event => {
  const p = event.target.dataset?.eokulP; if (!p || !lastImport) return;
  changeEokul({ map: { ...lastImport.map, [p]: event.target.value } });
});
$('eokul-preview').addEventListener('click', event => {
  const action = event.target.closest?.('[data-eokul-missing]')?.dataset.eokulMissing; if (!action) return;
  changeEokul({ dropMissing: action === 'drop' });
});
$('eokul-text').addEventListener('paste', event => {
  const text = event.clipboardData?.getData('text/plain') || '';
  if (!text.trim()) return;
  event.preventDefault();
  importEokul(text, event.clipboardData?.getData('text/html') || '');
});
// Text dropped into the box is taken like a paste; typing only clears the old message.
$('eokul-text').addEventListener('input', event => {
  if (/^insertFrom(Drop|Paste)/.test(event.inputType || '') && $('eokul-text').value.trim()) importEokul($('eokul-text').value);
  else $('eokul-error').textContent = '';
});
$('eokul-clipboard').onclick = async () => {
  let text = '', html = '';
  try {
    // The HTML flavour keeps empty cells; browsers that cannot read it give the text alone.
    try { for (const item of await navigator.clipboard.read()) { if (item.types.includes('text/html')) html = await (await item.getType('text/html')).text(); if (item.types.includes('text/plain')) text = await (await item.getType('text/plain')).text(); } } catch {}
    if (!text) text = await navigator.clipboard.readText();
    if (!text.trim()) throw new Error();
  } catch { $('eokul-error').textContent = 'Pano okunamadı. Kutuya tıklayıp Ctrl + V (Mac’te ⌘ + V) ile yapıştırın.'; $('eokul-text').focus(); return; }
  importEokul(text, html);
};
// Editable roster: number and name; the grades are shown here and entered in step 3.
// A grade computed from criterion scores is marked ✎; a missing one shows a dash.
function rosterGrade(s, i, p) {
  if (s[`manual${p}`]) { const r = evaluations[i]?.[p - 1]?.data?.result; return r === undefined ? '<span class="muted">✎</span>' : `${esc(format(r))} <span class="muted" title="Kriterlerden hesaplandı">✎</span>`; }
  return String(s[`p${p}`] ?? '').trim() ? esc(s[`p${p}`]) : '<span class="muted">—</span>';
}
function renderRoster() {
  const list = students(), count = list.filter(s => !isBlank(s)).length;
  $('roster-title').textContent = count ? `Listedeki öğrenciler (${count})` : 'Listedeki öğrenciler';
  $('roster').innerHTML = list.length ? `<table class="grid roster"><thead><tr><th class="c-idx">#</th><th class="c-no">No</th><th>Adı ve soyadı</th><th class="c-grade" title="Notlar 3. adımda düzenlenir">1. Perf.</th><th class="c-grade" title="Notlar 3. adımda düzenlenir">2. Perf.</th><th class="c-act"><span class="sr-only">Sil</span></th></tr></thead><tbody>${list.map((s, i) => `<tr data-id="${esc(s.id)}"><td class="c-idx">${i + 1}</td><td class="c-no"><input data-rfield="no" value="${esc(s.no)}" maxlength="30" inputmode="numeric" placeholder="No" aria-label="${i + 1}. satır numara"></td><td><input data-rfield="name" value="${esc(s.name)}" maxlength="150" placeholder="Adı ve soyadı" aria-label="${i + 1}. satır ad soyad"></td>${[1, 2].map(p => `<td class="c-grade">${rosterGrade(s, i, p)}</td>`).join('')}<td class="c-act"><button class="btn icon subtle" data-rremove aria-label="${i + 1}. satırı sil" title="Sil">×</button></td></tr>`).join('')}</tbody></table>` : '<p class="roster-empty">Henüz öğrenci yok. Yukarıdaki kutuya e-Okul listesini yapıştırın ya da tek tek ekleyin.</p>';
  markRosterDuplicates();
}
const markRosterDuplicates = () => markDuplicates('#roster [data-rfield="no"]');
$('roster').addEventListener('input', event => {
  const input = event.target, field = input.dataset.rfield, row = input.closest('tr[data-id]'); if (!field || !row) return;
  students()[indexOf(row.dataset.id)][field] = input.value; renderClassSelect(); renderSteps();
  if (field === 'no') markRosterDuplicates();
});
$('roster').addEventListener('keydown', event => {
  const input = event.target, field = input.dataset?.rfield; if (!field || event.key !== 'Enter') return;
  event.preventDefault();
  const row = input.closest('tr'), next = row.nextElementSibling?.querySelector(`[data-rfield="${field}"]`);
  if (next) next.focus(); else $('roster-add').click();
});
$('roster').addEventListener('click', event => {
  const button = event.target.closest('[data-rremove]'); if (!button) return;
  const i = indexOf(button.closest('tr').dataset.id), s = students()[i], restore = snapshot();
  students().splice(i, 1); renderAll();
  if (!isBlank(s)) undoable(`${s.name.trim() || 'Öğrenci'} silindi.`, restore);
});
$('roster-add').onclick = () => {
  if (students().length >= MAX_STUDENTS) return toast(`Bir sınıfta en fazla ${MAX_STUDENTS} öğrenci olabilir.`);
  students().push(blankStudent()); evaluateAll(); renderRoster(); renderSteps();
  $('roster').querySelector('tbody tr:last-child [data-rfield="no"]')?.focus();
};

// ---------- 1. Class details ----------
const INFO = { className: ['class', 'name'], book1: ['class', 'book1'], book2: ['class', 'book2'], school: ['profile', 'school'], teacher: ['profile', 'teacher'], year: ['profile', 'year'], date: ['profile', 'date'] };
function fillInfo() {
  for (const [id, [where, key]] of Object.entries(INFO)) { const input = $(`f-${id}`); if (document.activeElement !== input) input.value = (where === 'class' ? cls() : ws.profile)[key]; }
  $('f-level').value = lvl();
}
$('f-level').innerHTML = LEVEL_IDS.map(l => `<option value="${l}">${LEVELS[l].name}</option>`).join('');
// Mac keyboards copy and paste with ⌘.
if (/mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || navigator.userAgent)) {
  document.querySelectorAll('kbd[data-mod]').forEach(k => { k.textContent = '⌘'; });
  $('eokul-text').placeholder = 'Öğrenci listesini buraya yapıştırın (⌘ + V)';
}
// Another level has other scales: criterion scores typed for the old scales are
// dropped and the grades are distributed again to the new ones (undoable).
$('f-level').onchange = event => {
  const c = cls(), before = { level: c.level, name: c.name, students: structuredClone(c.students) }, next = Number(event.target.value);
  let scored = 0;
  for (const s of c.students) {
    if (s.manual1 || s.manual2) scored++;
    for (const p of [1, 2]) { delete s[`manual${p}`]; delete s[`accepted${p}`]; }
  }
  const renamed = renameForLevel(c, next);
  c.level = next; sheet = 'grades'; renderAll(); fillInfo();
  if (renamed) $('f-className').value = c.name; // fillInfo leaves a focused field alone
  const restore = () => { const k = ws.classes.find(x => x.id === c.id); if (!k) return; Object.assign(k, before); ws.activeId = k.id; sheet = 'grades'; renderAll(); fillInfo(); };
  undoable(`${classLabel(c)}: ${levelOf(next).name} çizelgeleri seçildi${renamed ? ` (sınıf adı ${c.name.trim()} yapıldı)` : ''}${scored ? `; ${scored} öğrencinin elle girilen kriter puanları kaldırıldı, notlar yeni ölçeklere dağıtıldı` : ''}.`, restore);
};
// A class named "9/C" with the 11th grade scales would print the wrong class on every sheet.
const gradeOfName = name => { const n = Number(String(name).trim().match(/^(\d{1,2})(?!\d)/)?.[1]); return [9, 10, 11, 12].includes(n) ? n : null; };
function levelMismatch(c = cls()) {
  const n = gradeOfName(c.name);
  return n && n !== c.level ? `Sınıf adı “${c.name.trim()}”, sınıf düzeyi ise ${levelOf(c.level).name}. Doğru düzeyi seçtiğinizi kontrol edin.` : '';
}
// When the level changes, a class name that starts with the old grade ("9/C") follows it ("11/C").
function renameForLevel(c, next) {
  const n = gradeOfName(c.name);
  if (!n || n === next) return false;
  c.name = c.name.replace(/^(\s*)\d{1,2}/, `$1${next}`); return true;
}
for (const [id, [where, key]] of Object.entries(INFO)) $(`f-${id}`).addEventListener('input', event => {
  const value = event.target.value;
  if (where === 'class') cls()[key] = value; else ws.profile[key] = value;
  renderClassSelect(); renderSteps();
});
function nextClassName() {
  const m = cls().name.match(/^(\d+)\s*[\/-]\s*([A-ZÇĞİÖŞÜ])$/u), letters = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';
  const next = m && letters[letters.indexOf(m[2]) + 1], name = next ? `${m[1]}/${next}` : '';
  return name && ws.classes.some(c => c.name === name) ? '' : name;
}
$('new-class').onclick = () => {
  const c = newClass(nextClassName(), lvl()); ws.classes.push(c); ws.activeId = c.id; sheet = 'grades'; sortState = null;
  renderAll(); fillInfo(); $('f-className').focus(); $('f-className').select();
  toast('Yeni sınıf eklendi. Bilgilerini girip öğrenci listesine geçin.');
};
$('class-select').onchange = event => {
  if ($('student-dialog').open) $('student-dialog').close();
  ws.activeId = event.target.value; sheet = 'grades'; sortState = null; renderAll(); fillInfo();
  toast(`${classLabel()} sınıfına geçildi.`);
};
$('delete-class').onclick = () => {
  const c = cls(), count = c.students.filter(s => !isBlank(s)).length;
  if (!confirm(`${classLabel(c)}${c.name.trim() ? ' sınıfı' : ''}${count ? ` ve ${count} öğrencisi` : ''} silinsin mi? Bu işlem geri alınamaz.`)) return;
  ws.classes = ws.classes.filter(x => x.id !== c.id);
  if (!ws.classes.length) ws.classes.push(newClass());
  ws.activeId = ws.classes[0].id; renderAll(); fillInfo(); toast(`${c.name.trim() || 'Sınıf'} silindi.`);
};

// ---------- File import, demo, backup ----------
// fileLevel: the grade level the workbook belongs to, when it tells. An empty class (or one
// being replaced) takes that level; otherwise the teacher is asked to choose first.
function addImported(list, replace, fileLevel = null) {
  const c = cls(), existing = replace ? [] : students().filter(s => !isBlank(s));
  if (existing.length + list.length > MAX_STUDENTS) throw new Error(`Bir sınıfta en fazla ${MAX_STUDENTS} öğrenci olabilir.`);
  const numbers = new Set(existing.map(s => s.no.trim()).filter(Boolean)), clash = list.find(s => s.no && numbers.has(s.no));
  if (clash) throw new Error(`${clash.no} numaralı öğrenci listede zaten var. “Mevcut listeyi silip bununla değiştir” seçeneğini işaretleyin.`);
  const switching = fileLevel && fileLevel !== c.level;
  if (switching && existing.length) throw new Error(`Bu dosya ${levelOf(fileLevel).name} ölçeklerine ait, bu sınıf ise ${levelOf(c.level).name}. 1. adımda sınıf düzeyini ${levelOf(fileLevel).name} yapın ya da “Mevcut listeyi silip bununla değiştir”i işaretleyin.`);
  const before = { level: c.level, name: c.name, students: structuredClone(c.students) };
  const restore = () => { const k = ws.classes.find(x => x.id === c.id); if (!k) return; Object.assign(k, before); ws.activeId = k.id; sheet = 'grades'; renderAll(); };
  if (switching) { renameForLevel(c, fileLevel); c.level = fileLevel; sheet = 'grades'; }
  c.students = [...existing, ...list]; renderAll();
  $('import-dialog').close(); $('import-file').value = '';
  const scored = list.filter(s => s.manual1 || s.manual2).length;
  undoable(`${list.length} öğrenci aktarıldı${scored ? `, ${scored} öğrencinin kriter puanları alındı` : ''}${switching ? `. Sınıf düzeyi dosyaya göre ${levelOf(fileLevel).name} yapıldı` : ''}.`, restore);
}
$('import-file').onchange = async event => {
  const file = event.target.files[0]; if (!file) return;
  $('import-error').textContent = '';
  try {
    if (file.size > 10 * 1024 * 1024) throw new Error('Dosya 10 MB sınırını aşıyor.');
    const { students: list, level: fileLevel } = /\.xlsx$/i.test(file.name) ? await importWorkbook(file, { withScores: $('import-scores').checked, level: lvl() }) : { students: studentsFromRows(parseDelimited(await file.text())), level: null };
    addImported(list, $('import-replace').checked, fileLevel);
  } catch (e) { $('import-error').textContent = e.message; event.target.value = ''; }
};
function download(blob, name) { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000); }
const fileName = ext => `performans-${cls().name.replace(/[^\p{L}\p{N}-]/gu, '-') || 'sinif'}-${ws.profile.date || 'rapor'}.${ext}`;
$('import-open').onclick = () => { $('import-error').textContent = ''; $('import-dialog').showModal(); };
$('demo').onclick = () => {
  const restore = snapshot(), taken = new Set(students().map(s => s.no.trim()));
  const demo = [['101', 'Örnek Öğrenci A', '80', '85'], ['102', 'Örnek Beyza Nur Kaya', '92', '90'], ['103', 'Örnek Ada Nur Demirtaş', '75', '100'], ['104', 'Örnek Öğrenci D', '64', '70'], ['105', 'Örnek Öğrenci E', '35', '']];
  cls().students = [...students().filter(s => !isBlank(s)), ...demo.map(([no, name, p1, p2]) => ({ ...blankStudent(), no: taken.has(no) ? '' : no, name, p1, p2 }))];
  renderAll(); undoable('Örnek öğrenciler eklendi.', restore);
};
$('clear').onclick = () => {
  if (!students().some(s => !isBlank(s))) return toast('Liste zaten boş.');
  const restore = snapshot(); cls().students = []; renderAll(); undoable('Liste temizlendi.', restore);
};
$('backup').onclick = downloadBackup;
$('backup-top').onclick = downloadBackup;
$('restore').onclick = () => $('restore-file').click();
$('restore-file').onchange = async event => {
  const file = event.target.files[0]; if (!file) return;
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error('Yedek dosyası çok büyük.');
    const restored = parseWorkspace(JSON.parse(await file.text()));
    if (hasWork() && !confirm('Yedek, şu anki tüm sınıfların yerini alacak. Devam edilsin mi?')) return;
    ws = restored; sheet = 'grades'; backupState = workJSON(); backupTime = '';
    renderAll(); fillInfo(); toast(`Yedek açıldı: ${ws.classes.length} sınıf.`);
  } catch (e) { toast(e instanceof SyntaxError ? 'Yedek dosyası okunamadı.' : e.message); } finally { event.target.value = ''; }
};
// The help describes the formulas of the active class's grade level.
$('help').onclick = () => {
  for (const p of [1, 2]) { $(`help-p${p}-title`).textContent = `${p}. Performans · ${level().name}`; $(`help-p${p}`).innerHTML = level().performances[p].help; }
  $('help-dialog').showModal();
};
for (const d of document.querySelectorAll('dialog.modal')) d.addEventListener('click', event => { if (event.target === d) d.close(); });

// ---------- Checks, printing and Excel ----------
function issueList() {
  const items = [], numbers = new Set();
  students().forEach((s, i) => {
    if (isBlank(s)) return;
    const who = s.name.trim() || `${i + 1}. satır`, no = s.no.trim();
    if (!s.name.trim()) items.push({ i, field: 'name', text: `${i + 1}. satırda öğrenci adı eksik.` });
    // The same check as the report: a number used twice blocks the output.
    if (no) { if (numbers.has(no)) items.push({ i, field: 'no', text: `${who}: ${no} öğrenci numarası listede birden fazla kez var. Numarayı düzeltin.` }); numbers.add(no); }
    for (const p of [1, 2]) {
      const entry = evaluations[i][p - 1], st = gradeStatus(s, entry, p);
      if (st.kind === 'error') items.push({ i, field: `p${p}`, text: `${who}: ${p}. performans notu geçersiz.` });
      if (st.kind === 'pending') items.push({ i, p, field: `p${p}`, accept: true, text: `${who}: ${p}. performans için ${format(st.target)} girildi; ${st.belowMin ? `ölçeklerle en düşük ${format(st.min)} üretilebildiği için` : 'ölçekler bu notu tam üretemediği için'} çıktıya ${format(st.result)} yazılacak. Onaylayın veya notu değiştirin.` });
      if (st.kind === 'incomplete') {
        const r = rubricsFor(p).find(r => entry.scores[r.id].some(v => v === null));
        items.push({ i, field: `p${p}`, rubric: r.id, k: entry.scores[r.id].indexOf(null), text: `${who}: ${st.missing.map(m => `${m.name} ${m.count} kriter`).join(', ')} boş.` });
      }
    }
  });
  return items;
}
// ---------- 4. Output ----------
const blocked = () => reportIssues(reportState(), evaluations).length > 0;
function renderOutput() {
  const items = issueList(), stop = blocked();
  $('out-lead').textContent = `${level().name} ortak performans çizelgesi ve yedi ölçek A4 yatay sayfalara hazırlanır.`;
  for (const id of ['print', 'export-excel', 'print-summary', 'print-scales']) $(id).disabled = stop;
  if (stop) {
    // The list explains every reason the report checks; it is never empty while the output is blocked.
    const list = items.length
      ? `<p>Aşağıdaki maddeler giderilmeden çıktı alınamaz. Bir maddeye tıklayınca ilgili hücreye gidersiniz.</p><ul>${items.slice(0, 40).map((it, n) => `<li><button class="btn link" data-issue="${n}">${esc(it.text)}</button>${it.accept ? ` <button class="btn mini" data-accept-issue="${n}">Onayla</button>` : ''}</li>`).join('')}${items.length > 40 ? `<li class="muted">… ve ${items.length - 40} uyarı daha</li>` : ''}</ul>`
      : `<ul>${reportIssues(reportState(), evaluations).slice(0, 40).map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
    $('out-status').innerHTML = `<div class="card issues"><h2>Yazdırmadan önce kontrol edin</h2>${list}</div>`;
    $('out-status').querySelector('ul')?.addEventListener('click', event => {
      const accept = event.target.closest('[data-accept-issue]');
      if (accept) { const it = items[Number(accept.dataset.acceptIssue)]; acceptGrade(it.i, it.p); renderOutput(); return; }
      const b = event.target.closest('[data-issue]'); if (b) goTo(items[Number(b.dataset.issue)]);
    });
    return;
  }
  const models = reportModels(reportState(), evaluations), summary = models.filter(m => !m.spec).length, scales = models.length - summary;
  const count = students().filter(s => s.name.trim()).length, mismatch = levelMismatch();
  $('out-status').innerHTML = `<div class="card ready"><b>✓ ${count} öğrencinin çizelgeleri hazır.</b><span>Ortak çizelge ${summary} sayfa · 7 ölçek ${scales} sayfa · toplam ${models.length} sayfa (A4 yatay)</span>${mismatch ? `<span class="warn-text">${esc(mismatch)}</span>` : ''}</div>`;
}
// Browsers that read the @page size print in landscape on their own. Older ones
// (Safari before 18.2) drop the rule, so the teacher is told to pick landscape.
const pageSizeSupported = (() => {
  try {
    const el = document.createElement('style'); el.textContent = '@page{size:297mm 210mm}'; document.head.appendChild(el);
    const supported = Boolean(el.sheet?.cssRules[0]?.style?.getPropertyValue('size')); el.remove(); return supported;
  } catch { return true; }
})();
$('print-hint').hidden = pageSizeSupported;
let printScope = 'all';
const fillPrint = () => { $('print-root').innerHTML = blocked() ? '<p>Yazdırmadan önce uyarıları giderin.</p>' : buildReportHTML(reportState(), evaluations, printScope); };
function printReport(scope) {
  if (blocked()) return showStep(4);
  printScope = scope; fillPrint(); window.print(); printScope = 'all';
}
$('print').onclick = () => printReport('all');
$('print-summary').onclick = () => printReport('summary');
$('print-scales').onclick = () => printReport('scales');
$('export-excel').onclick = async () => {
  if (blocked()) return showStep(4);
  const button = $('export-excel'), label = button.innerHTML; button.disabled = true; button.textContent = 'Hazırlanıyor…';
  try { download(await createWorkbook(reportState(), evaluations), fileName('xlsx')); toast('Excel dosyası indirildi.'); }
  catch { toast('Excel oluşturulamadı. Tekrar deneyin.'); }
  finally { button.disabled = false; button.innerHTML = label; }
};
window.addEventListener('beforeprint', fillPrint);
window.addEventListener('afterprint', () => { $('print-root').innerHTML = ''; });
// Leaving or reloading the page discards the work; ask first.
window.addEventListener('beforeunload', event => { if (hasWork()) { event.preventDefault(); event.returnValue = ''; } });

evaluateAll(); showStep(1);
