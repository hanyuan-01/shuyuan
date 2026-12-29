import { readFileSync } from 'node:fs';

const folk = JSON.parse(readFileSync(new URL('./vendor/chenggu-reference.json', import.meta.url), 'utf8'));
const stems = [...'甲乙丙丁戊己庚辛壬癸'];
const stemElements = [...'木木火火土土金金水水'];
const seasons = [
  { label: '春', months: '寅卯辰', order: '木火水金土' },
  { label: '夏', months: '巳午未', order: '火土木水金' },
  { label: '秋', months: '申酉戌', order: '金水土火木' },
  { label: '冬', months: '亥子丑', order: '水木金土火' },
];
const monthChapterStarts = [5, 9, 14, 18, 23, 27, 31, 35, 40, 44];
const seasonSource = 'https://www.shidianguji.com/zh/mid-page/7459881163236327461';

export function boneWeight({ lunarYearPillar, month, day, hourBranch }) {
  if (!hourBranch || month < 1) return null;
  const { YEAR, MONTH, DAY, HOUR, SONG } = folk.tables;
  const parts = { year: YEAR[lunarYearPillar], month: MONTH[month], day: DAY[day], hour: HOUR[hourBranch] };
  if (!Object.values(parts).every(Number.isInteger)) return null;
  const total = Object.values(parts).reduce((sum, weight) => sum + weight, 0);
  return {
    total, parts, verse: SONG[total], source: folk.source,
    label: Math.floor(total / 10) + ' 两 ' + total % 10 + ' 钱',
  };
}

export function studyChart(pillars, details) {
  const seasonIndex = seasons.findIndex(({ months }) => months.includes(pillars.month.branch));
  const season = seasons[seasonIndex];
  const dayStem = pillars.day.stem;
  const monthBranch = pillars.month.branch;
  const stemIndex = stems.indexOf(dayStem);
  const stages = Object.fromEntries([...season.order].map((element, index) => [element, [...'旺相休囚死'][index]]));
  const otherStems = [pillars.year, pillars.month, pillars.hour].filter(Boolean).map(({ stem }) => stem);
  const hidden = details?.month?.hiddenStems ?? [];
  const gods = details?.month?.hiddenTenGods ?? [];
  const exposedMonthStems = hidden.map((stem, index) => ({ stem, tenGod: gods[index] }))
    .filter(({ stem }) => otherStems.includes(stem));
  const qtb = String(monthChapterStarts[stemIndex] + seasonIndex).padStart(3, '0');
  const references = [
    { book: '滴天髓', chapter: '天干论 · ' + dayStem,
      reason: '按本盘日干查阅，原文与注家条件需合看。',
      url: 'https://zh.wikisource.org/w/index.php?title=滴天髓/02&oldid=3211656' },
    { book: '穷通宝鉴', chapter: '三' + season.label + dayStem + stemElements[stemIndex],
      reason: dayStem === '甲' && monthBranch === '午'
        ? '五月甲木，此处先看癸、丁、庚的配置。再核对透干、藏干和全局寒暖。'
        : '按日干与月令定位调候章节，按本盘实际透干、藏干复核。',
      url: 'https://changxianyi.com/guji/qiongtong/ws-20260914/chapter-' + qtb + '/' },
    { book: '八字提要', chapter: dayStem + '日' + monthBranch + '月',
      reason: '书目影印索引。按日、月与时辰找对应段落。',
      url: 'https://commons.wikimedia.org/wiki/File:NLC511-51003343-75959_八字提要.pdf' },
    { book: '子平真诠', chapter: '论生克先后分吉凶',
      reason: '查月令取用和四柱配合方法。',
      url: 'https://changxianyi.com/guji/ziping/wz-20260914/chapter-021/' },
    { book: '三命通会', chapter: '卷二',
      reason: '查五行、干支及刑冲合害的卷内说明。',
      url: 'https://zh.wikisource.org/wiki/三命通會_(四庫全書本)/卷02' },
    { book: '渊海子平', chapter: '全书目录',
      reason: '按格局或术语查原书条目。',
      url: 'https://zh.wikisource.org/wiki/淵海子平' },
  ];
  return {
    season: season.label, stages, seasonSource,
    monthBranch, monthMainQi: hidden[0] ?? null, monthMainTenGod: gods[0] ?? null,
    exposedMonthStems, references,
  };
}
