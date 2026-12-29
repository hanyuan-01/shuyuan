// 正官格藏透、合冲和高低的事实判定。均以具体柱位作为作用对象。
import { STEM_ELEMENT } from './stem-branch.mjs';
const KEYS = ['year', 'month', 'day', 'hour'];
const LABEL = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };
const ADVERSE = new Set(['六冲', '相刑', '相破', '六害']);
const pairKeys = relation => KEYS.filter(key => String(relation.columns ?? '').includes(LABEL[key]));

export function reviewOfficerInteractions(facts, relations) {
  const hidden = Object.entries(facts.hidden ?? {}).flatMap(([key, rows]) => rows.map(star => {
    const exposed = (facts.visible ?? []).filter(item => item.stem === star.stem);
    const completed = (facts.combinations ?? []).filter(item => item.complete
      && item.element === STEM_ELEMENT[star.stem] && (item.positions ?? []).includes(key));
    return {
      key, branch: facts.branches[key], stem: star.stem, tenGod: star.tenGod,
      activation: exposed.length ? 'exposed_same_stem'
        : completed.length ? 'same_element_complete_bureau' : 'latent_only',
      exposedAt: exposed.map(item => item.key),
      completeBureaus: completed.map(item => ({ type: item.type, name: item.name, element: item.element })),
      note: exposed.length ? '同干透出；藏干作为该透干的根，不重复增加一颗透星'
        : completed.length ? '同五行成局，只证明局气；不把整局等同某一阴阳十神透干'
          : '仅藏，不直接当作已发动的伤官、七杀或救神',
    };
  }));
  const branchReviews = relations.filter(item => ADVERSE.has(item.type)).map(relation => {
    const keys = pairKeys(relation);
    const roots = hidden.filter(star => keys.includes(star.key));
    const affected = roots.filter(star => ['正官', '正印', '偏印', '正财', '偏财'].includes(star.tenGod));
    const joining = relations.filter(item => ['六合', '三合', '三会'].includes(item.type)
      && pairKeys(item).some(key => keys.includes(key)));
    const monthOfficer = affected.some(item => item.key === 'month' && item.tenGod === '正官');
    return {
      type: relation.type, characters: relation.characters, keys,
      affectedRoots: affected,
      status: joining.length ? 'combination_and_damage_coexist'
        : monthOfficer ? 'officer_month_root_at_risk' : 'other_root_at_risk',
      rescueCandidates: joining.map(item => ({ type: item.type, characters: item.characters,
        keys: pairKeys(item), sameTarget: pairKeys(item).some(key => keys.includes(key)),
        verified: false })),
      remainingOfficerRoots: hidden.filter(star => star.tenGod === '正官' && !keys.includes(star.key)),
      decision: joining.length
        ? '合与刑冲破害同时作用于已定位支；合不自动消除冲，分别保留双方作用'
        : '已定位受影响根气；支的关系不直接等同该藏干消失或格败',
    };
  });
  return { hidden, branchReviews,
    rules: { hiddenNotExposed: '藏而未透不直接当透星',
      rootsNotStars: '同干透藏相应作为根，不重复计透星',
      coexistence: '合冲并见不以一个关系覆盖另一个关系' } };
}

export function assessOfficerRank(decision, facts, formationStatus, existingRank) {
  if (!decision.interactions) return { eligible: false, status: 'input_incomplete', level: null,
    conclusion: '正官格事实输入不完整，无法评定情力', limitations: decision.blockers ?? [] };
  const eligible = ['formed', 'rescued'].includes(formationStatus);
  const exposed = facts.visible.filter(item => ['正官', '正印', '偏印', '正财', '偏财'].includes(item.tenGod));
  const adverseKeys = new Set(decision.interactions.branchReviews.flatMap(item => item.keys));
  const rootItems = exposed.map(star => {
    const root = facts.roots?.byVisibleStem?.find(item => item.key === star.key && item.stem === star.stem);
    const roots = root?.exactRoots ?? [];
    return { ...star, exactRoots: roots,
      remainingRoots: roots.filter(item => !adverseKeys.has(item.key)),
      status: !root?.evidenceComplete ? 'unknown' : !roots.length ? 'no_exact_root'
        : roots.every(item => adverseKeys.has(item.key)) ? 'all_exact_roots_at_risk' : 'root_supported',
    };
  });
  const available = decision.routes.filter(route => route.status === 'supported'
    && !['ZQ32-04', 'ZQ32-10'].includes(route.id));
  const limitations = [
    ...decision.interactions.branchReviews.map(item => `${item.characters}${item.type}：${item.decision}`),
    ...decision.wealthSealBindings.map(() => '财印合绊，不能把受合双辅当作有情'),
    ...(facts.visible.some(item => item.tenGod === '正印') && facts.visible.some(item => item.tenGod === '偏印')
      ? ['正偏印同时透出，分别保留各自根气及作用，不能直接以“印多”升降等级'] : []),
  ];
  const level = eligible && existingRank?.status === 'judged' ? existingRank.level : null;
  return {
    eligible, status: !eligible ? 'not_eligible' : level ? 'graded' : 'evidence_assessed_no_absolute_grade',
    level,
    affection: { status: eligible && available.length ? 'route_supported' : 'not_established',
      routes: available.map(item => ({ id: item.id, name: item.name })) },
    force: { monthOfficer: decision.interactions.hidden.filter(item => item.key === 'month' && item.tenGod === '正官'),
      exposedStars: rootItems,
      dayMaster: facts.roots?.byVisibleStem?.find(item => item.key === 'day') ?? null },
    relativeAssessment: decision.routes.some(item => item.name === '财生官' && item.status === 'supported')
      ? '财生官路线有生扶依据；单财与单印的篇内比较不能自动换算整盘高低'
      : '按已成立路线列情力与限制，不按十神数量或均衡度定级',
    limitations,
    conclusion: !eligible ? '格局尚未成立或救应未确认，不评高低'
      : level ? existingRank.basis
        : '有情、根气和受损事实已逐项判定；没有足够依据映射绝对上中下，保留事实层结论',
    scope: '执行项目判定规格第十二节的等级出口；无明确等级依据时不编造等级',
  };
}
