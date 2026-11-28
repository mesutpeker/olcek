// Corrections of evident errors in the reference workbooks: typos, a task description
// copied from another task and level texts copied from another criterion.
// rubrics.js and rubrics-10-11.js stay a faithful copy of the source workbooks
// (tests/extract_*.py); these fixes are applied when the scales are loaded. Every fix
// names the source text it replaces; the tests report a fix that no longer matches.

// Replaced wherever they occur in a scale's texts (title, note, criteria, level texts).
export const TEXT_FIXES = [
  // Typos (book scales of every grade, 9th grade speaking, 11th grade writing)
  ['tartışırır', 'tartışır'],
  ['üretirir', 'üretir'],
  ['kuramuştur', 'kurmuştur'],
  ['oldukça başarılır.', 'oldukça başarılıdır.'],
  ['değerlendirmemiştir. 4 puan)', 'değerlendirmemiştir. (4 puan)'],
  // 9th grade, 1. Tema Konuşma: a speaking task, not a writing task
  ['Düşüncelerimi Sunuyorum başlıklı yazma performans', 'Düşüncelerimi Sunuyorum başlıklı konuşma performans'],
  ['sürdürme etkili bir tamamlama', 'sürdürme etkili bir şekilde tamamlama'],
  ['düzeyde zenginleşmiştir', 'düzeyde zenginleştirmiştir'],
  // 9th grade, 1. Tema Konuşma "Beden Dili": the lowest level read as a success; levels follow 2. Tema Konuşma
  ['etkili kullanmış, dinleyicilerle yeterli göz teması kurmamıştır', 'etkili kullanmamış, dinleyicilerle yeterli göz teması kurmamıştır'],
  ['dinleyicilerle yeterli göz teması kurmuştur', 'dinleyicilerle kabul edilebilir düzeyde göz teması kurmuştur'],
  ['dinleyicilerle yeterli iyi düzeyde göz teması', 'dinleyicilerle iyi düzeyde göz teması'],
  ['dinleyicilerle çok iyi göz teması', 'dinleyicilerle çok iyi düzeyde göz teması'],
  // 9th grade, 2. Tema Konuşma
  ['ve planlama doğrultusunda', 've plan doğrultusunda'],
  ['gerçekleştirme istenilen çok iyi düzeyde', 'gerçekleştirme çok iyi düzeyde'],
  ['kabul edilebilir düzeyde temasını', 'kabul edilebilir düzeyde göz temasını'],
  // 10th grade, 2. Tema Yazma: the note described the podcast task of 2. Tema Konuşma;
  // its criteria assess an informative text turned into a literary one.
  ['BELİRLENEN BİR ŞAİR İLE İLGİLİ POTCAST HAZIRLANACAK', 'SEÇİLEN ÖĞRETİCİ BİR METİN EDEBÎ METNE DÖNÜŞTÜRÜLECEK'],
];

// Level texts copied from another criterion, replaced with the wording of the same
// criterion's other levels. criterion and level count from 0; without a level every level.
export const CELL_FIXES = [
  // 9th grade, 1. Tema Konuşma "Söz varlığı": the lowest level repeated "Organizasyon".
  { rubric: 'speak1', criterion: 2, level: 0, from: 'Duygu ve düşüncelerini tutarlı bir biçimde organize edememiştir.', to: 'Bağlama uygun zengin bir kelime hazinesiyle anlatımını zenginleştirememiştir.' },
  // 9th grade, 2. Tema Konuşma "Söz varlığı": a speaking task assessed a written product.
  { rubric: 'speak2', criterion: 2, from: 'Yazılı ürünü imge', to: 'Sunumu imge' },
  // 9th grade, 2. Tema Konuşma "İçerik kurgusu" (2nd and 3rd rows): levels copied from other criteria.
  { rubric: 'speak2', criterion: 8, level: 0, from: 'Yazılı ürünü imge ve çağrışım değeri yüksek ifadelerle yeterli düzeyde zenginleştirmemiştir.', to: 'Sunumda açık ve örtük iletilere yer vermemiştir.' },
  { rubric: 'speak2', criterion: 8, level: 1, from: 'Yazılı ürünü imge ve çağrışım değeri yüksek ifadelerle kabul edilebilir düzeyde zenginleştirmiştir.', to: 'Sunumda açık ve örtük iletilere kabul edilebilir düzeyde yer vermiştir.' },
  { rubric: 'speak2', criterion: 9, level: 1, from: 'Gereksiz ses tekrarlarına düşmeden sunumu akıcı bir şekilde iyi düzeyde gerçekleştirmiştir.', to: 'Sunumda karşılaştırma, betimleme, benzetme gibi düşünceyi geliştirme yollarından kabul edilebilir düzeyde yararlanmıştır.' },
];

export const fixText = text => typeof text === 'string' ? TEXT_FIXES.reduce((t, [from, to]) => t.replaceAll(from, to), text) : text;
const cellFixes = (r, k, j) => CELL_FIXES.filter(f => f.rubric === r.id && f.criterion === k && (f.level ?? j) === j);
const TEXT_KEYS = ['description', 'note', 'title', 'evaluation', 'subtitle'];

// The scales with every correction applied (the source objects are not changed).
export function applyFixes(rubrics) {
  return rubrics.map(r => {
    const criteria = r.criteria.map((c, k) => ({
      ...c,
      label: fixText(c.label),
      ...(typeof c.note === 'string' ? { note: fixText(c.note) } : {}),
      descriptions: c.descriptions.map((d, j) => fixText(cellFixes(r, k, j).reduce((t, f) => t.replace(f.from, f.to), d))),
    }));
    const fixed = { ...r, criteria };
    for (const key of TEXT_KEYS) if (typeof r[key] === 'string') fixed[key] = fixText(r[key]);
    return fixed;
  });
}

// Source texts of the fixes that no longer occur in the given (uncorrected) scales.
export function unusedFixes(rubrics) {
  const texts = rubrics.flatMap(r => [...TEXT_KEYS.map(key => r[key]), ...r.criteria.flatMap(c => [c.label, c.note, ...c.descriptions])]).filter(t => typeof t === 'string');
  return [
    ...TEXT_FIXES.filter(([from]) => !texts.some(t => t.includes(from))).map(([from]) => from),
    ...CELL_FIXES.filter(f => {
      const c = rubrics.find(r => r.id === f.rubric)?.criteria[f.criterion];
      return !c?.descriptions.some((d, j) => (f.level ?? j) === j && d.includes(f.from));
    }).map(f => f.from),
  ];
}
