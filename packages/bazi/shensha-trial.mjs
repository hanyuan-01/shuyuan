import { extraClassicalShensha } from './shensha-classical.mjs';

const groups = [
  { members: '申子辰', horse: '寅', general: '子', canopy: '辰', peach: '酉', robbery: '巳', loss: '亥', calamity: '午' },
  { members: '寅午戌', horse: '申', general: '午', canopy: '戌', peach: '卯', robbery: '亥', loss: '巳', calamity: '子' },
  { members: '亥卯未', horse: '巳', general: '卯', canopy: '未', peach: '子', robbery: '申', loss: '寅', calamity: '酉' },
  { members: '巳酉丑', horse: '亥', general: '酉', canopy: '丑', peach: '午', robbery: '寅', loss: '申', calamity: '卯' },
];
const rules = [
  { key: 'horse', name: '驿马', description: '按年支所属三合组查驿马位。',
    source: '《三命通会》卷三〈论驿马〉', url: 'https://www.shidianguji.com/book/HY1521/chapter/1mgq6ib6dn8ju' },
  { key: 'general', name: '将星', description: '以年支所属三合组的中位为将星。',
    source: '《三命通会》卷三〈论将星华盖〉', url: 'https://www.shidianguji.com/book/SK1610/chapter/1m8rrfw2pczlr' },
  { key: 'canopy', name: '华盖', description: '以年支所属三合组的墓库为华盖。',
    source: '《五行精纪》卷二十〈论华盖〉', url: 'https://www.shidianguji.com/mid-page/7589399401229238323' },
  { key: 'peach', name: '咸池', description: '这里只显示按年支命中的咸池支位。《三命通会》本篇附注还要求纳音与所属组同类；支位命中不足以据该附注认定。',
    source: '《三命通会》卷二〈论咸池〉', url: 'https://www.shidianguji.com/ens/book/NGJ89241199902970167139/chapter/1lvoreq7zrx9y' },
  { key: 'robbery', name: '劫煞', description: '以年支所属三合组的绝处为劫煞。',
    source: '《三命通会》卷三〈论劫煞亡神〉', url: 'https://www.shidianguji.com/ens/book/SK1610/chapter/1kf5v6v49sx7p' },
  { key: 'loss', name: '亡神', description: '以年支所属三合组取相应亡神位；保留书中分组。',
    source: '《三命通会》卷三〈论劫煞亡神〉', url: 'https://www.shidianguji.com/ens/book/SK1610/chapter/1kf5v6v49sx7p' },
  { key:'calamity', name:'灾煞', description:'查年支三合组的将星对冲位，并记录命中柱。',
    source:'《三命通会》卷三〈论灾煞〉', url:'https://www.shidianguji.com/book/SK1610/chapter/1kutiho2qw4cz' },
];

const bladeBranches = { 甲:'卯', 丙:'午', 庚:'酉', 壬:'子' };

const rankBranches = { 甲:'寅', 乙:'卯', 丙:'巳', 丁:'午', 戊:'巳', 己:'午', 庚:'申', 辛:'酉', 壬:'亥', 癸:'子' };
const nobleBranches = { 甲:'丑未', 乙:'子申', 丙:'酉亥', 丁:'酉亥', 戊:'丑未', 己:'子申', 庚:'丑未', 辛:'寅午', 壬:'卯巳', 癸:'卯巳' };
const combines = { 甲:'己', 乙:'庚', 丙:'辛', 丁:'壬', 戊:'癸', 己:'甲', 庚:'乙', 辛:'丙', 壬:'丁', 癸:'戊' };
const monthVirtue = [
  { branches:'申子辰', stem:'壬' }, { branches:'寅午戌', stem:'丙' },
  { branches:'亥卯未', stem:'甲' }, { branches:'巳酉丑', stem:'庚' },
];
const yueDeSource = 'https://www.shidianguji.com/book/SK1610/chapter/1kf5v6v49rvad';

const monthVoid = [
  { branches: '寅午戌', stem: '壬' }, { branches: '亥卯未', stem: '庚' },
  { branches: '申子辰', stem: '丙' }, { branches: '巳酉丑', stem: '甲' },
];
const pardonDays = [
  { months: '寅卯辰', day: '戊寅', season: '春' }, { months: '巳午未', day: '甲午', season: '夏' },
  { months: '申酉戌', day: '戊申', season: '秋' }, { months: '亥子丑', day: '甲子', season: '冬' },
];
const seasonSource = 'https://zh.wikisource.org/w/index.php?oldid=657369#論天月徳';

function pardonMatch(pillars) {
  const monthBranch = pillars.month?.branch;
  const { stem, branch } = pillars.day ?? {};
  const season = monthBranch && pardonDays.find(item => item.months.includes(monthBranch));
  if (!season || season.day !== stem + branch) return [];
  return [{
    name: '天赦日', position: 'day', basis: 'monthBranch', basisBranch: monthBranch,
    targetBranch: season.day, targetField: 'pillar',
    description: '按月支定四季，仅查日柱。春戊寅、夏甲午、秋戊申、冬甲子；此盘属' + season.season + '季。',
    source: '《三命通会》卷三〈论天月德〉', url: seasonSource,
  }];
}

function additionalMatches(pillars) {
  const dayStem = pillars.day?.stem;
  const month = monthVirtue.find(group => group.branches.includes(pillars.month?.branch));
  const monthStem = month?.stem;
  const voidStem = monthVoid.find(group => group.branches.includes(pillars.month?.branch))?.stem;
  const definitions = [
    {
      name: '月空', basis: 'monthBranch', basisBranch: pillars.month?.branch, field: 'stem', targets: voidStem,
      description: '以月支所属三合组取月空干，再查原局透干。月空与旬空的查法不同。',
      source: '《三命通会》卷三〈论天月德〉', url: seasonSource,
    },
    {
      name:'禄神', basis:'dayStem', basisBranch:dayStem, field:'branch', targets:rankBranches[dayStem],
      description:'按日干查其临官禄位；当前展示原局的干支对应。',
      source:'《三命通会》卷三〈论十干禄〉', url:'https://www.shidianguji.com/book/SK1610/chapter/1kt0az5bjdm2z',
    },
    {
      name:'天乙贵人（候选）', basis:'dayStem', basisBranch:dayStem, field:'branch', targets:nobleBranches[dayStem],
      description:'并列显示常用贵人两候选地支。古籍同篇另载昼夜、冬夏分取及不同配法，暂不自动选用。',
      source:'《三命通会》卷三〈论天乙贵人〉', url:'https://www.shidianguji.com/book/SK1610/chapter/1kf5v6v49r605',
    },
    {
      name:'月德贵人', basis:'monthBranch', basisBranch:pillars.month?.branch, field:'stem', targets:monthStem,
      description:'以月支所归三合组取月德干，再查盘面透干。',
      source:'《三命通会》卷三〈论天月德〉', url:yueDeSource,
    },
    {
      name:'月德合', basis:'monthBranch', basisBranch:pillars.month?.branch, field:'stem', targets:combines[monthStem],
      description:'以月德干的五合对象为月德合，并记录命中天干所在柱。',
      source:'《三命通会》卷三〈论天月德〉', url:yueDeSource,
    },
  ];

  return definitions.flatMap(({ field, targets, ...definition }) => {
    if (!targets) return [];
    return Object.entries(pillars)
      .filter(([, pillar]) => pillar?.[field] && targets.includes(pillar[field]))
      .map(([position, pillar]) => ({ ...definition, position, targetBranch: pillar[field], targetField: field }));
  });
}

export function previewShensha(pillars, sex) {
  const group = groups.find(({ members }) => members.includes(pillars.year.branch));
  if (!group) return [];
  const hits = rules.flatMap(({ key, ...rule }) => Object.entries(pillars)
    .filter(([, pillar]) => pillar?.branch === group[key])
    .map(([position]) => ({
      ...rule, position, basis: 'year', basisBranch: pillars.year.branch,
      targetBranch: group[key],
    })));
  const dayStem = pillars.day?.stem;
  const target = bladeBranches[dayStem];
  if (target) {
    for (const [position, pillar] of Object.entries(pillars)) {
      if (pillar?.branch !== target) continue;
      hits.push({
        name: '羊刃', description: '采用子平阳干取法，当前只启用本章明列的甲、丙、庚、壬对照。',
        source: '《三命通会》卷三〈论羊刃〉', url: 'https://www.shidianguji.com/book/SK1610/chapter/1kutiho2qupsj',
        position, basis: 'dayStem', basisBranch: dayStem, targetBranch: target,
      });
    }
  }
  return hits.concat(additionalMatches(pillars), pardonMatch(pillars), extraClassicalShensha(pillars, sex));
}
