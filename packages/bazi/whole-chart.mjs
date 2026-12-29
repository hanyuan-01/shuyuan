import { elementGenerates, elementOvercomes, tenGodGroup } from './stem-branch.mjs';

const ROLES = { peer: '比劫帮身', resource: '印星生身', output: '食伤泄身', wealth: '财星耗身', officer: '官杀制身' };
const MONTH_ROLE = { same: '同类帮身', generatedBy: '生扶日主', generates: '日主泄气于月令',
  overcomes: '日主克月令之气，有耗身方向', controlledBy: '月令之气制日主' };
const SEASONS = { 寅: '春', 卯: '春', 辰: '季春', 巳: '夏', 午: '夏', 未: '季夏',
  申: '秋', 酉: '秋', 戌: '季秋', 亥: '冬', 子: '冬', 丑: '季冬' };
const BRANCH_RISKS = new Set(['六冲', '相刑', '相害', '六害', '相破']);
const nameOf = star => `${star.position}${star.stem}（${star.tenGod}）`;
const columnsOf = relation => String(relation.columns ?? '').split(/\s*[×、]\s*/u);
const columnOf = star => star.position.slice(0, 2);

export function analyzeWholeChart({ facts, strength, climate, basicPattern }) {
  if (facts?.status !== 'ok') return null;
  const relations = facts.relations ?? [];
  const roots = facts.roots.byVisibleStem;
  const visible = facts.visible.map(star => ({ ...star, root: roots.find(item => item.key === star.key) }));
  const day = visible.find(star => star.key === 'day');
  const hidden = Object.entries(facts.hidden.byPillar).flatMap(([key, stems]) => stems.map(star => ({ ...star, key })));
  const groups = Object.entries(ROLES).map(([id, label]) => ({ id, label,
    exposed: visible.filter(star => star.exposed && tenGodGroup(star.tenGod) === id),
    hidden: hidden.filter(star => tenGodGroup(star.tenGod) === id),
  }));
  const month = facts.month;
  const monthStar = hidden.find(star => star.key === 'month' && star.stem === month.mainQi.stem);
  const nodes = visible.map(star => ({ ...star, id: star.key }));
  if (monthStar && !visible.some(star => star.stem === monthStar.stem)) {
    nodes.push({ ...monthStar, id: 'month-main-qi', layer: 'hidden' });
  }
  const season = SEASONS[month.branch];
  const rootSlots = day.root?.sameElementRoots ?? [];
  const rootRisks = rootSlots.flatMap(root => relations.filter(relation => BRANCH_RISKS.has(relation.type)
    && columnsOf(relation).includes(root.position.slice(0, 2))).map(relation => ({ root, relation })));
  const touchedRoots = new Set(rootRisks.map(item => item.root.key));
  const supporting = groups.filter(group => ['peer', 'resource'].includes(group.id)).flatMap(group => group.exposed);
  const demanding = groups.filter(group => ['output', 'wealth', 'officer'].includes(group.id)).flatMap(group => group.exposed);
  const status = facts.complete ? 'assessed' : 'partial_input';
  const body = facts.complete ? strength?.label ?? '身势待核' : '时柱未知，身势只作初判';
  const monthText = `${month.branch}月本气${month.mainQi.stem}${month.mainQi.tenGod}，${MONTH_ROLE[strength?.command?.relation] ?? '得令关系待核'}`;
  const rootText = rootSlots.length ? `同类根见于${rootSlots.map(root => `${root.position}${root.branch}藏${root.stem}`).join('、')}`
    : facts.complete ? '四支未见同类根' : '已知三支未见同类根';
  const tension = supporting.length && demanding.length ? '生扶与克泄耗两边均透，须结合月令及根气看承受条件'
    : supporting.length ? '透干以印比生扶为主，支中其他作用另查'
      : demanding.length ? '透干见克泄耗，须看月令和支中有无依托' : '已知透干未支持确定主线';
  const pairs = nodes.flatMap(from => nodes.flatMap(to => {
    if (from.id === to.id) return [];
    const type = elementGenerates(from.element, to.element) ? '生'
      : elementOvercomes(from.element, to.element) ? '克' : null;
    if (!type) return [];
    return [{ from: from.id, to: to.id, type, text: `${nameOf(from)}${type}${nameOf(to)}` }];
  }));
  const routes = [];
  for (const [name, sequence] of [
    ['官印相生', ['officer', 'resource', 'day']], ['食伤生财', ['day', 'output', 'wealth']],
    ['财生官杀', ['day', 'wealth', 'officer']],
  ]) {
    for (const first of nodes.filter(star => (star.key === 'day' ? 'day' : tenGodGroup(star.tenGod)) === sequence[0])) {
      for (const middle of nodes.filter(star => tenGodGroup(star.tenGod) === sequence[1])) {
        for (const last of nodes.filter(star => (star.key === 'day' ? 'day' : tenGodGroup(star.tenGod)) === sequence[2])) {
          const incoming = pairs.find(pair => pair.from === first.id && pair.to === middle.id);
          const outgoing = pairs.find(pair => pair.from === middle.id && pair.to === last.id && pair.type === '生');
          if (!incoming || !outgoing || incoming.type !== (name === '财生官杀' ? '克' : '生')) continue;
          const interference = pairs.filter(pair => pair.type === '克' && pair.to === middle.id && pair.from !== first.id);
          const combinations = relations.filter(relation => relation.field === 'stem' && relation.type.includes('合')
            && columnsOf(relation).some(column => [first, middle, last].some(star => star.layer !== 'hidden' && column === columnOf(star))));
          const usesHidden = [first, middle, last].some(star => star.layer === 'hidden');
          routes.push({ name, status: interference.length || combinations.length ? 'competing_directions' : 'direction_present',
            steps: [incoming, outgoing], interference, combinations, usesHidden,
            text: `${name}可见生克方向（${incoming.text}，${outgoing.text}）${usesHidden ? '，含未透的月令本气' : ''}${interference.length || combinations.length ? '，链内另有制克或合的牵制线索' : ''}` });
        }
      }
    }
  }
  const checks = [];
  const controlNames = { '食神:七杀': '食神制杀', '伤官:正官': '伤官见官',
    '偏印:食神': '偏印制食', '劫财:正财': '劫财克财' };
  for (const pair of pairs.filter(item => item.type === '克')) {
    const from = nodes.find(star => star.id === pair.from);
    const to = nodes.find(star => star.id === pair.to);
    const name = controlNames[`${from.tenGod}:${to.tenGod}`]
      ?? (tenGodGroup(from.tenGod) === 'wealth' && tenGodGroup(to.tenGod) === 'resource' ? '财克印' : null);
    if (!name) continue;
    checks.push({ name, pair, status: 'direction_present',
      text: `${name}的方向可见（${pair.text}），${from.layer === 'hidden' || to.layer === 'hidden' ? '涉及未透月令本气，' : ''}实际制化程度待核` });
  }
  const caveats = [
    ...(!facts.complete ? ['时柱缺失，未见之根与十神只代表已知三柱'] : []),
    ...(month.commander.status !== 'ok' ? ['交节后司令未定，当前得令说明据月令本气'] : []),
    ...rootRisks.map(({ root, relation }) => `${root.position}${root.branch}藏${root.stem}的根位涉及${relation.characters}${relation.type}，实际受损须结合全盘`),
    ...(strength?.status === 'balanced_region' ? ['强弱在临界带，保留双方依据'] : []),
  ];
  const branchFindings = relations.filter(relation => ['三合', '三会'].includes(relation.type)
    || (BRANCH_RISKS.has(relation.type) || relation.type === '六合')
      && columnsOf(relation).some(column => ['月柱', '日柱'].includes(column)))
    .map(relation => ({ ...relation, text: `${relation.columns}见${relation.characters}${relation.label ?? relation.type}`
      + (relation.status === '三支齐见' ? '，具备方局的支位条件，实际化气另核' : '，关系指向月令或日支') }));
  const summary = `${day.stem}${day.element}日主，${season}生。${monthText}。${body}，${rootText}。${tension}。`;
  return { status, summary, dayMaster: day, month, season, groups, pairs, routes, checks, branchFindings, rootRisks,
    unaffectedRootPositions: [...new Set(rootSlots.filter(root => !touchedRoots.has(root.key)).map(root => root.position))],
    mainPattern: basicPattern?.name ?? null,
    climate: { status: climate?.status ?? 'undetermined', evidence: climate?.reason ?? climate?.conclusion ?? null,
      source: climate?.sources?.[0] ?? null },
    caveats, source: { book: '枢元', chapter: '全盘结构综合', locator: 'packages/bazi/whole-chart.mjs',
      textLayerStatus: 'project_interpretation' },
  };
}
