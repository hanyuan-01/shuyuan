import { QIONGTONG_SEASONS, QIONGTONG_SOURCE } from './qiongtong-table.mjs';
import { CLIMATE_MONTH_RULES } from './climate-month-rules.mjs';

// Structured readings of specific clauses. Keep the edition and the matching
// phrase at the boundary so these conditions are never applied to another cell.
const RULES = [
  { id: 'QT-JIA-YIN', day: '甲', months: '寅', anchor: '癸藏丙透',
    purpose: '初春余寒，先核丙火温养，再核癸水润木',
    wants: [['丙', '主用', '温养', 'rooted'], ['癸', '配用', '润木', 'hidden']],
    blockers: { 丙: '壬癸' } },
  { id: 'QT-JIA-WU', day: '甲', months: '午', anchor: '五月先癸后丁',
    purpose: '五月甲木先润，丁次之，庚另列配合；缺癸时原条另许看丁',
    wants: [['癸', '主用', '润木', 'rooted'], ['丁', '配用', '配合癸水', 'visible', '癸'],
      ['庚', '配用', '癸水之后的配合', 'visible', '癸'], ['丁', '替代候选', '缺癸时另看', 'rooted', '!癸']],
    blockers: { 癸: '戊己' } },
  { id: 'QT-BING-WU', day: '丙', months: '午', anchor: '得壬高透',
    purpose: '夏火旺时核壬水调节，庚金为水源线索',
    wants: [['壬', '主用', '济夏火', 'rooted'], ['庚', '配用', '助壬水', 'visible', '壬']],
    blockers: { 壬: '戊己' } },
  { id: 'QT-DING-WINTER', day: '丁', months: '亥子丑', seasonal: '三冬', anchor: '甲木为尊，庚金佐之',
    purpose: '三冬丁火通则，先甲引丁，再核庚佐甲及己合甲。子月另有癸旺且全无比印的条件段',
    wants: [['甲', '主用', '引丁续火', 'rooted'], ['庚', '配用', '佐甲', 'visible', '甲']],
    blockers: { 甲: '辛' } },
  { id: 'QT-WU-WU', day: '戊', months: '午', anchor: '先看壬水，次取甲木',
    purpose: '仲夏戊土先核壬水润燥，再核甲木，丙火酌用',
    wants: [['壬', '主用', '润燥', 'rooted'], ['甲', '配用', '壬水之后配合', 'visible', '壬'],
      ['丙', '酌用', '另核加火条件', 'review']],
    blockers: { 壬: '戊己' } },
  { id: 'QT-GENG-WU', day: '庚', months: '午', anchor: '专用壬水，癸又次之',
    purpose: '仲夏庚金先壬水、次癸，须查戊己是否透出制水',
    wants: [['壬', '主用', '缓火济金', 'rooted'], ['癸', '配用', '癸藏辅助壬水', 'hidden', '壬'],
      ['壬', '分支取用', '壬藏且有透金发源', 'hidden', ['!+壬', '+庚辛']],
      ['癸', '分支取用', '癸透带辛', 'rooted', '+辛']],
    blockers: { 壬: '戊己', 癸: '戊己' } },
  { id: 'QT-GENG-SHEN', day: '庚', months: '申', anchor: '专用丁火煅炼，次取甲木引丁',
    purpose: '申月庚先用丁，再核甲引丁，壬癸过来制丁须另查',
    wants: [['丁', '主用', '煅庚', 'rooted'], ['甲', '配用', '引丁', 'visible', '丁']],
    blockers: { 丁: '壬癸' } },
  { id: 'QT-XIN-YOU', day: '辛', months: '酉', anchor: '无戊、不宜用甲',
    purpose: '酉月辛先看壬水流通。甲木只在有戊土需制时列入这条取用',
    wants: [['壬', '主用', '流通淘洗', 'rooted'], ['甲', '有条件配用', '制已见戊土', 'visible', '+戊']],
    blockers: { 壬: '戊己' } },
  { id: 'QT-GUI-ZI', day: '癸', months: '子', anchor: '专用丙火解冻',
    purpose: '子月癸先看丙火，辛金滋扶排在丙火承接之后',
    wants: [['丙', '主用', '解冻', 'rooted'], ['辛', '配用', '随暖滋扶', 'visible', '丙']],
    blockers: { 丙: '壬癸' } },
];

// These cells have an explicit main/secondary sequence in their local edition.
// Where the following lines give exceptions, this table evaluates only that
// sequence; it does not infer that a different route is excluded.
const SEQUENCES = [
  ['甲辰', '先取庚金，次用壬水', '庚', '壬', '整木', '配水', { 壬: '戊己' }],
  ['甲酉', '丁火为先，次用丙火', '丁', '丙', '制秋金', '助火', { 丁: '壬癸' }],
  ['甲丑', '先用庚噼甲', '庚', '丁', '佐木引火', '温木', { 丁: '壬癸' }],
  ['乙寅', '以丙火为先，癸水次之', '丙', '癸', '温养', '温后润木', { 丙: '壬癸' }],
  ['丙巳', '宜专用壬水', '壬', '庚', '调节炎火', '发水源', { 壬: '戊己' }],
  ['丙戌', '先用甲木，次取壬水', '甲', '壬', '疏土护火', '配水', { 甲: '庚辛', 壬: '戊己' }],
  ['丁辰', '先用甲木引丁制土，次看庚金', '甲', '庚', '引丁制土', '佐甲'],
  ['戊未', '先看癸水，次用丙火甲木', '癸', '丙甲', '润燥', '配用火木', { 癸: '戊己' }],
  ['戊亥', '先用甲木，次取丙火', '甲', '丙', '疏土', '暖土', { 甲: '庚辛' }],
  ['己卯', '先取甲木疏之，忌合', '甲', '癸', '疏土', '润土', { 癸: '戊己' }],
  ['庚寅', '先用丙暖庚性', '丙', '甲', '暖庚', '疏土', { 丙: '壬癸' }],
  ['庚卯', '专用丁火，借甲引丁', '丁', '甲', '炼金', '引丁', { 丁: '壬癸' }],
  ['庚未', '先用丁火，次取甲木', '丁', '甲', '暖炼', '引丁', { 丁: '癸' }],
  ['庚戌', '宜先用甲疏，后用壬洗', '甲', '壬', '疏土', '淘洗', { 壬: '己' }],
  ['庚丑', '先取丙火解冻，次取丁火炼金', '丙', '丁甲', '解冻', '暖炼与引火', { 丙: '壬癸', 丁: '壬癸' }],
  ['辛亥', '先用壬水，次取丙火', '壬', '丙', '清润', '配火', { 壬: '戊己' }],
  ['壬辰', '先用甲疏季土，次取庚金', '甲', '庚', '疏季土', '续水源'],
  ['壬子', '先取戊土，次用丙火', '戊', '丙', '约束水势', '温暖', { 戊: '甲乙' }],
  ['癸寅', '先用辛金，生癸水之源，次用丙火照暖', '辛', '丙', '滋水源', '照暖', { 辛: '丙丁' }],
].map(([pair, anchor, main, assistants, first, next, blockers = {}]) => ({
  id: `QT-${pair}`, day: pair[0], months: pair[1], anchor,
  purpose: `先核${main}${first}，再核${assistants}${next}。本条仅核这条取用顺序。`,
  wants: [[main, '主用', first, 'rooted'], ...[...assistants].map(stem => [stem, '配用', next, 'visible', main])],
  blockers,
}));

const ALL_RULES = [...RULES, ...SEQUENCES, ...CLIMATE_MONTH_RULES];

export function selectClimateRule(day, month, source) {
  for (const rule of ALL_RULES.filter(entry => entry.day === day && entry.months.includes(month))) {
    const seasonal = rule.seasonal && QIONGTONG_SEASONS.find(entry => entry.stem === day && entry.season === rule.seasonal);
    if (!(seasonal?.text ?? source.text)?.includes(rule.anchor)) continue;
    const midwinterDing = rule.id === 'QT-DING-WINTER' && month === '子' && source.text.includes('全无比印')
      ? [['戊', '分支取用', '子月正条的癸旺、无比印时另核戊透', 'visible', ['^癸', '!甲乙丙丁']]]
      : [];
    return { ...rule, wants: [...rule.wants, ...midwinterDing], source: { ...QIONGTONG_SOURCE, level: seasonal ? '季节通则' : source.precision,
      heading: seasonal ? rule.seasonal + day : source.heading, line: seasonal?.line ?? source.line } };
  }
  return null;
}
