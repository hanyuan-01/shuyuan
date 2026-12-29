import { validatePatternInput } from './input-validation.mjs';
import { computeNatalFacts } from './natal-facts.mjs';
import { PATTERN_SOURCES } from './pattern.mjs';

export const zipingSchool = Object.freeze({
  id: 'ziping-monthly',
  name: '子平真诠 · 月令格局',
  version: 'ziping-monthly-v1',
});

const monthly = PATTERN_SOURCES.monthOnly;
const changes = PATTERN_SOURCES.variation;
const positions = { year: '年干', month: '月干', hour: '时干' };
const names = { 比肩: '比肩', 劫财: '劫财' };

export function readZipingMonth(pillars, options = {}) {
  const input = validatePatternInput(pillars, options);
  if (input.status !== 'ok') return { status: 'insufficient_chart', school: zipingSchool, issues: input.issues };
  const facts = computeNatalFacts(pillars, input.patternOptions);
  const { dayStem } = facts;
  const monthBranch = facts.month.branch;
  const monthStems = facts.hidden.byPillar.month.map(({ stem, tenGod }) => ({
    stem, tenGod,
    visibleIn: Object.keys(positions).filter(key => pillars[key]?.stem === stem),
  }));
  const evidence = [
    {
      id: 'month-anchor',
      text: `以日干${dayStem}配月令${monthBranch}。月令藏干按排盘顺序为${monthStems.map(item => item.stem + '（' + item.tenGod + '）').join('、')}。`,
      source: monthly,
    },
    {
      id: 'month-visible',
      text: monthStems.map(item => item.visibleIn.length
        ? `${item.stem}（${item.tenGod}）透在${item.visibleIn.map(key => positions[key]).join('、')}`
        : `${item.stem}（${item.tenGod}）未见透出`).join('，') + '。只核对已知的年、月、时干。',
      source: changes,
    },
  ];
  const base = monthStems[0];
  if (Object.hasOwn(names, base.tenGod)) {
    evidence.push({
      id: 'peer-month',
      text: `月令本气${base.stem}为${base.tenGod}。此类先进入禄、劫、刃的分辨，再查四柱透干会支以另寻取用。`,
      source: monthly,
    });
  } else {
    evidence.push({
      id: 'base-candidate',
      text: `月令本气${base.stem}为${base.tenGod}，列为初查候选。有其他藏干透出时，须结合全局复核取法。`,
      source: changes,
    });
  }

  const variant = monthStems.find(item => item.stem === '丙' && item.visibleIn.length);
  if (dayStem === '辛' && monthBranch === '寅' && variant) {
    evidence.push({
      id: 'xin-yin-bing',
      text: '辛日寅月，月藏丙火正官已透。命中原书所举财转官的候选条件，接着需复核全局。',
      source: changes,
    });
  }

  const limitations = ['本版只做到取格候选。格局成败、救应、合化和岁运断事待逐条编入规则。'];
  if (!facts.complete) limitations.unshift('时柱未知，透干和取格候选只依据已知三柱。');
  return { status: 'preliminary', school: zipingSchool, evidence, limitations, hiddenRule: facts.hidden.rule };
}
