// 格局成败救应。
// 逐条对应《子平真诠》〈论用神成败救应〉原文，每条规则都带原句，命中与否单独可查。
// 只判「成」「败」「带忌」「救应」四类事实，不合成吉凶断语。
import { PATTERN_SOURCES, judgePurity, hiddenFactsIntegrity } from './pattern.mjs';
import { listNatalRelations } from './relations-trial.mjs';
import { patternQualityImplementationStatus } from './pattern-quality-status.mjs';
import { STEMS, STEM_ELEMENT, tenGod } from './stem-branch.mjs';
import { YANG_REN_BRANCH } from './month-command.mjs';
import { reviewPatternSequence } from './pattern-sequence.mjs';
import { reviewStorehouseClash } from './pattern-storehouse-guard.mjs';

const Q = PATTERN_SOURCES.quotes;
const S = PATTERN_SOURCES;
const CLASSIC_SOURCE = (chapter, number) => ({
  book: '子平真诠', chapter,
  url: `https://changxianyi.com/guji/ziping/wz-20260914/chapter-${String(number).padStart(3, '0')}/`,
  edition: '常先电子参考本 wz-20260914',
  textLayerStatus: 'unadjudicated',
  textLayerNote: '电子录文可定位；正文与后人解释尚未逐段辨明，未核定为沈氏正文。',
});
const ELEMENT_GENERATION_CYCLE = ['木', '火', '土', '金', '水'];
function stemGeneratesStem(from, to) {
  const fromElement = STEM_ELEMENT[from?.stem];
  const toElement = STEM_ELEMENT[to?.stem];
  const fromIndex = ELEMENT_GENERATION_CYCLE.indexOf(fromElement);
  return fromIndex >= 0 && toElement === ELEMENT_GENERATION_CYCLE[(fromIndex + 1) % ELEMENT_GENERATION_CYCLE.length];
}

function occurrencesByGod(ctx, ...gods) {
  return [
    ...ctx.visibleByGod(...gods).map(item => ({ ...item, layer: '透干' })),
    ...ctx.hiddenByGod(...gods).map(item => ({
      ...item, layer: '藏干', branch: ctx.facts.branches?.[item.key] ?? null,
    })),
  ];
}

function generationPairs(sources, targets) {
  return sources.flatMap(source => targets
    .filter(target => stemGeneratesStem(source, target))
    .map(target => ({ source, target })));
}

function controlDirectionPairs(sources, targets) {
  return sources.flatMap(source => targets.filter(target => {
    const from = ELEMENT_GENERATION_CYCLE.indexOf(STEM_ELEMENT[source?.stem]);
    return from >= 0 && STEM_ELEMENT[target?.stem]
      === ELEMENT_GENERATION_CYCLE[(from + 2) % ELEMENT_GENERATION_CYCLE.length];
  }).map(target => ({ from: source, to: target })));
}

function occurrenceName(item) {
  return item.layer === '藏干'
    ? `${item.position}${item.branch ?? ''}藏${item.stem}${item.tenGod ?? ''}`
    : `${item.position}${item.stem}${item.tenGod ?? ''}`;
}

// Mixed Qi labels annotate how the pattern was obtained; they are not a
// separate classical pattern family. Match the source rule against the
// selected pattern name while preserving that annotation in the report.
function rulePatternName(pattern) {
  const stripMixedQi = value => typeof value === 'string'
    ? value.replace(/（(?:杂气|杂气会支)）$/u, '')
    : null;
  const primary = stripMixedQi(pattern?.name);
  // Keep a named primary family authoritative. A generic category label such
  // as “杂气格” has no chapter-10 rule family by itself, though; when the
  // upstream resolution has selected a concrete use pattern, applicability
  // must follow that selected route just as rank evaluation does.
  if (PATTERN_MAIN_GODS[primary]) return primary;
  const selectedUse = stripMixedQi(pattern?.useName);
  if (PATTERN_MAIN_GODS[selectedUse]) return selectedUse;
  // A mixed-storehouse route can select a method label (e.g. “月劫格”) that
  // has no chapter-10 family of its own. Keep that selection visible, while
  // still checking the independently preserved month-command base family.
  const base = stripMixedQi(pattern?.baseName);
  return PATTERN_MAIN_GODS[base] ? base : primary;
}

function patternRouteUnresolved(formation) {
  if (!formation) return false;
  const candidate = formation.patternCandidate;
  // A known month god that does not itself name a ten-god pattern (for example
  // 比肩 in a four-storehouse month) cannot be replaced by an unselected mixed-Qi
  // candidate. A specifically named, resolved method route is already selected,
  // however, and must reach its own pattern-specific 成败 clauses.
  const selectedMethodUse = candidate?.kind === 'method'
    && candidate?.status === 'candidate'
    && Boolean(candidate?.name)
    && formation.patternResolutionStatus === 'resolved';
  if (formation.patternExistence?.status === 'known_without_named_pattern'
      && candidate?.status === 'candidate'
      && !selectedMethodUse) return true;
  if (formation.formationEligible === true) return false;
  if (formation.formationEligible !== false) return false;
  if (formation?.status === 'not_assessed') return true;
  // When a production caller supplies an explicit resolution state, anything
  // other than resolved blocks promotion. Direct rule-unit calls may omit this
  // metadata; preserve their narrow rule-fact evaluation without implying a
  // full chart conclusion.
  if (formation.patternResolutionStatus != null && formation.patternResolutionStatus !== 'resolved') return true;
  if (['competing_candidates', 'unresolved'].includes(candidate?.kind)) return true;
  return false;
}

const PATTERN_MAIN_GODS = Object.freeze({
  正官格: ['正官'],
  正财格: ['正财'],
  偏财格: ['偏财'],
  正印格: ['正印'],
  偏印格: ['偏印'],
  食神格: ['食神'],
  七杀格: ['七杀'],
  伤官格: ['伤官'],
});

function mainPatternGodEvidence(patternName, facts) {
  const names = PATTERN_MAIN_GODS[patternName];
  const integrity = hiddenFactsIntegrity(facts);
  if (!integrity.complete) return { status: 'unknown', names: names ?? [], reason: integrity.reason };
  if (!names) return { status: 'not_applicable', names: [] };
  if (names.some(name => facts.tenGods.has(name))) return { status: 'present', names };
  return { status: 'absent', names };
}

function wuWuMonthFireSealRoute(ctx) {
  const facts = ctx.facts;
  if (facts.dayStem !== '戊' || facts.monthBranch !== '午') return { status: 'absent' };
  if (!hiddenFactsIntegrity(facts).complete) {
    return { status: 'unknown', reason: hiddenFactsIntegrity(facts).reason };
  }
  const fireBureau = (facts.combinations ?? []).filter(item => item.complete
    && item.involvesMonth && item.element === '火' && ['三合', '三会'].includes(item.type));
  const exposedBingSeal = ctx.visibleByGod('偏印').filter(item => item.stem === '丙');
  return {
    status: exposedBingSeal.length > 0 && fireBureau.length > 0 ? 'matched' : 'absent',
    fireBureau,
    exposedBingSeal,
  };
}

// 命中的辅助事实。全部从盘面直读，不做推断。
function buildContext(facts, pattern, relations, strength = null) {
  const monthBranch = facts.monthBranch;
  const monthRelations = relations.filter(item => typeof item.columns === 'string'
    && item.columns.includes('月柱'));
  const damaged = monthRelations.filter(item => ['六冲', '相刑', '六害', '相害'].includes(item.type));
  const brokenOnly = monthRelations.filter(item => item.type === '相破');
  const branchCombos = [
    ...facts.combinations.filter(item => item.complete && item.involvesMonth),
    // 「刑冲而会合以解之」不只指三合三会。月支参与的六合也应作为救应候选，
    // 否则会漏掉原文所说的会合解刑冲。救应仍要与本格、具体关系一并复核。
    ...monthRelations.filter(item => item.type === '六合').map(item => ({
      ...item,
      name: `${item.characters}六合`,
      complete: true,
      involvesMonth: true,
    })),
  ];

  const visibleStems = facts.visible.map(item => item.stem);
  const stemOvercomesGod = (fromGod, toGod) => facts.visible.some(from => from.tenGod === fromGod
    && facts.visible.some(to => to.tenGod === toGod && relations.some(relation =>
      relation.field === 'stem' && relation.type === '天干相克'
      && relation.label === `${from.stem}克${to.stem}`)));
  const combined = stem => {
    const pairs = relations.filter(item => item.type === '天干五合' && item.characters.includes(stem));
    return pairs.map(item => ({
      with: item.characters.split('').find(ch => ch !== stem),
      columns: item.columns,
      element: item.element,
    }));
  };

  const god = name => facts.tenGods.has(name);
  const visibleGod = name => facts.visibleGods.has(name);
  const stemPositionName = key => ({ year: '年干', month: '月干', day: '日干', hour: '时干' })[key] ?? `${key ?? '未定位'}干`;
  // chartFacts.visible deliberately stores a normalized pillar key, not a
  // display label. Enrich the rule context once so clauses using `position`
  // cannot render “undefined” or invent their own inconsistent mapping.
  const visibleByGod = (...names) => facts.visible
    .filter(star => names.includes(star.tenGod))
    .map(star => ({ ...star, position: stemPositionName(star.key) }));
  const positionName = key => ({ year: '年柱', month: '月柱', day: '日柱', hour: '时柱' })[key] ?? key;
  const hiddenByGod = (...names) => Object.entries(facts.hidden ?? {}).flatMap(([key, stars]) =>
    (Array.isArray(stars) ? stars : [])
      .filter(star => names.includes(star.tenGod))
      .map(star => ({ ...star, key, position: positionName(key) })));
  const visibleControlPairs = (fromNames, toNames) => visibleByGod(...fromNames)
    .flatMap(from => visibleByGod(...toNames)
      .filter(to => relations.some(relation => {
        if (relation.field !== 'stem' || relation.type !== '天干相克'
          || relation.label !== `${from.stem}克${to.stem}`) return false;
        return relation.columns === `${positionName(from.key)} × ${positionName(to.key)}`
          || relation.columns === `${positionName(to.key)} × ${positionName(from.key)}`;
      }))
      .map(to => ({ from, to })));
  const combinationsForGods = (...names) => visibleByGod(...names).flatMap(star =>
    combined(star.stem)
      .filter(item => item.columns?.split(' × ').includes(positionName(star.key)))
      .map(item => ({ ...item, stem: star.stem, tenGod: star.tenGod,
      position: positionName(star.key) })));
  const weightOf = name => facts.count[name] ?? 0;
  const describeGods = (...names) => {
    const hiddenComplete = Boolean(facts.hidden) && hiddenFactsIntegrity(facts).complete;
    return names.map(name => {
      const visible = visibleByGod(name).map(item => `${item.position}${item.stem}`).join('、') || '未透';
      const hidden = hiddenByGod(name).map(item => `${item.position}${facts.branches?.[item.key] ?? ''}藏${item.stem}`).join('、');
      return `${name}[透：${visible}；藏：${hiddenComplete ? hidden || '未见' : '资料未全'}；程序权重${weightOf(name).toFixed(2)}]`;
    }).join('；');
  };

  return {
    facts, pattern, relations, strength,
    monthBranch, monthRelations, damaged, brokenOnly, branchCombos,
    visibleStems, combined, god, visibleGod, weightOf,
    visibleByGod, hiddenByGod, combinationsForGods, describeGods,
    visibleControlPairs,
    stemOvercomesGod,
    has: (...names) => names.some(name => facts.tenGods.has(name)),
    hasAll: (...names) => names.every(name => facts.tenGods.has(name)),
    sees: (...names) => names.some(name => facts.visibleGods.has(name)),
    seesAll: (...names) => names.every(name => facts.visibleGods.has(name)),
    orderOf: (...names) => {
      const positions = { year: 0, month: 1, day: 2, hour: 3 };
      const items = facts.visible.filter(star => names.includes(star.tenGod));
      // A single position is meaningful only when the requested ten-god is
      // unique. Callers that need every occurrence must use positionsOf().
      return items.length === 1 ? positions[items[0].key] : -1;
    },
    positionsOf: (...names) => {
      const positions = { year: 0, month: 1, day: 2, hour: 3 };
      return facts.visible
        .filter(star => names.includes(star.tenGod))
        .map(star => positions[star.key])
        .filter(position => Number.isInteger(position));
    },
  };
}

function sameElementRootEvidence(facts, stem) {
  if (!facts?.hidden || typeof facts.hidden !== 'object' || !hiddenFactsIntegrity(facts).complete) return null;
  const targetElement = facts.elementOf?.(stem);
  const hidden = Object.values(facts.hidden).flat();
  if (!targetElement || !Array.isArray(hidden)) return null;
  const positions = { year: '年支', month: '月支', day: '日支', hour: '时支' };
  const roots = Object.entries(facts.hidden).flatMap(([key, items]) => items
    .filter(item => item?.stem && facts.elementOf?.(item.stem) === targetElement)
    .map(item => ({
      stem: item.stem,
      tenGod: item.tenGod,
      level: item.level,
      pillar: positions[key] ?? key,
      match: item.stem === stem ? 'same_stem' : 'same_element_other_stem',
    })));
  return { stem, element: targetElement, status: roots.length ? 'present' : 'absent', roots };
}

function clearOutputWealth(ctx, output) {
  if (!hiddenFactsIntegrity(ctx.facts).complete || ctx.facts.monthHidden?.[0]?.tenGod !== output) return null;
  const projected = ctx.visibleByGod(output);
  const wealth = ctx.visibleByGod('正财', '偏财');
  if (projected.length !== 1 || wealth.length !== 1 || ctx.sees('比肩', '劫财', '正印', '偏印')
    || ctx.has('正官', '七杀') || ctx.branchCombos.length) return null;
  const [source] = projected;
  const [target] = wealth;
  if (source.stem !== ctx.facts.monthHidden[0].stem || !stemGeneratesStem(source, target)) return null;
  const pillars = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };
  const changed = (key, kinds) => ctx.relations.some(row => kinds.includes(row.type)
    && row.columns?.split(' × ').includes(pillars[key]));
  if (changed(source.key, ['天干五合']) || ctx.relations.some(row => row.type === '天干五合'
    && row.columns?.split(' × ').includes(pillars[target.key])
    && !row.columns?.split(' × ').includes(pillars.day))) return null;
  const disrupted = ['六冲', '相刑', '三刑', '六害', '相破'];
  if (changed('month', disrupted)) return null;
  const roots = Object.entries(ctx.facts.hidden).filter(([key, rows]) =>
    !changed(key, disrupted) && rows.some(row => row.stem === target.stem));
  if (!roots.length) return null;
  const evidence = `${occurrenceName(source)}承月令生${occurrenceName(target)}，财根见${roots.map(([key]) => pillars[key]).join('、')}`;
  return {
    verifiedCondition: true,
    detail: `按生财清局规则，${evidence}。无官杀、透印或透比劫，月令未另成会合。食伤无合绊，财未被第三干合走；日主合财不单凭五合判失财。`,
    evidenceScope: 'project_clear_output_wealth_route',
    verifiedSubconditions: [{ id: 'clear-output-wealth', requirement: '生财清局的项目充分条件', status: 'present', evidence: [evidence] }],
  };
}

const POSITION_COLUMNS = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };
const POSITION_ORDER = ['year', 'month', 'day', 'hour'];
const ROOT_DISRUPTIONS = new Set(['六冲', '相刑', '三刑', '六害', '相害', '相破']);

function stableRootKeys(ctx, stem, sameElement = false) {
  return Object.entries(ctx.facts.hidden).filter(([key, rows]) => rows.some(row => row.stem === stem
    || (sameElement && STEM_ELEMENT[row.stem] === STEM_ELEMENT[stem]))
    && !ctx.relations.some(row => ROOT_DISRUPTIONS.has(row.type)
      && row.columns?.split(' × ').includes(POSITION_COLUMNS[key]))).map(([key]) => key);
}

function exposedUnbound(ctx, occurrence) {
  return !ctx.relations.some(row => row.type === '天干五合'
    && row.columns?.split(' × ').includes(POSITION_COLUMNS[occurrence.key]));
}

function lightWealthAgainstRootedSeal(ctx) {
  if (!hiddenFactsIntegrity(ctx.facts).complete || ctx.sees('正官', '七杀')) return null;
  const [wealth, anotherWealth] = ctx.visibleByGod('正财', '偏财');
  if (!wealth || anotherWealth || !exposedUnbound(ctx, wealth)) return null;
  const monthSeal = ctx.facts.hidden?.month?.[0];
  if (!['正印', '偏印'].includes(monthSeal?.tenGod)) return null;
  const sealRoots = stableRootKeys(ctx, monthSeal.stem).filter(key => ctx.facts.hidden[key][0].stem === monthSeal.stem);
  if (!sealRoots.includes('month') || sealRoots.length < 2) return null;
  const [root, anotherRoot] = ctx.hiddenByGod('正财', '偏财');
  if (!root || anotherRoot || root.stem !== wealth.stem || root.level !== '余气'
    || !stableRootKeys(ctx, wealth.stem).includes(root.key)) return null;
  const closePeer = ctx.visibleByGod('比肩', '劫财').some(item => exposedUnbound(ctx, item)
    && stableRootKeys(ctx, item.stem, true).length > 0
    && Math.abs(POSITION_ORDER.indexOf(item.key) - POSITION_ORDER.indexOf(wealth.key)) === 1);
  const wealthFeeders = ctx.visibleByGod('食神', '伤官').filter(item => exposedUnbound(ctx, item)
    && stableRootKeys(ctx, item.stem, true).length > 0 && stemGeneratesStem(item, wealth));
  return closePeer ? null : { wealth, root, monthSeal, sealRoots, wealthFeeders };
}

function rootedBodySealWithOutput(ctx) {
  if (!hiddenFactsIntegrity(ctx.facts).complete || ctx.sees('正官', '七杀', '正财', '偏财', '正印', '偏印')) return null;
  const [output, secondOutput] = ctx.visibleByGod('食神', '伤官');
  if (!output || secondOutput || !ctx.sees('比肩', '劫财') || !exposedUnbound(ctx, output)) return null;
  const monthSeal = ctx.facts.hidden?.month?.[0];
  if (!['正印', '偏印'].includes(monthSeal?.tenGod)) return null;
  const ownRoots = stableRootKeys(ctx, ctx.facts.dayStem).filter(key => ctx.facts.hidden[key][0].stem === ctx.facts.dayStem);
  const sealRoots = stableRootKeys(ctx, monthSeal.stem, true).filter(key =>
    ['正印', '偏印'].includes(ctx.facts.hidden[key][0].tenGod));
  const outputRoots = stableRootKeys(ctx, output.stem);
  if (!ownRoots.includes('day') || ownRoots.length < 2 || !sealRoots.includes('month') || sealRoots.length < 2
    || !outputRoots.length || !stemGeneratesStem({ stem: ctx.facts.dayStem }, output)) return null;
  return { ownRoots, sealRoots, output, outputRoots };
}

function bladeUsesOutputToFeedWealth(ctx) {
  if (!hiddenFactsIntegrity(ctx.facts).complete || YANG_REN_BRANCH[ctx.facts.dayStem] !== ctx.facts.monthBranch
    || ctx.sees('正官', '七杀', '正印', '偏印')) return null;
  const [wealth, secondWealth] = ctx.visibleByGod('正财', '偏财');
  const [output, secondOutput] = ctx.visibleByGod('食神', '伤官');
  const bladeStem = ctx.facts.hidden?.month?.[0]?.stem;
  const blade = ctx.visibleByGod('比肩', '劫财').find(item => item.stem === bladeStem);
  if (!blade || !wealth || secondWealth || !output || secondOutput
    || ![blade, wealth, output].every(star => exposedUnbound(ctx, star))) return null;
  const wealthRoots = stableRootKeys(ctx, wealth.stem).filter(key => ctx.facts.hidden[key][0].stem === wealth.stem);
  const outputRoots = stableRootKeys(ctx, output.stem);
  if (!wealthRoots.length || !outputRoots.length || !stableRootKeys(ctx, blade.stem).includes('month')
    || !stemGeneratesStem(blade, output) || !stemGeneratesStem(output, wealth)) return null;
  return { blade, wealth, output, wealthRoots, outputRoots };
}

function onlyAdjacentPair(ctx, left, right) {
  const columns = [POSITION_COLUMNS[left.key], POSITION_COLUMNS[right.key]];
  if (Math.abs(POSITION_ORDER.indexOf(left.key) - POSITION_ORDER.indexOf(right.key)) !== 1) return false;
  const rows = ctx.relations.filter(row => row.type === '天干五合'
    && row.columns?.split(' × ').some(column => columns.includes(column)));
  return rows.length === 1 && columns.every(column => rows[0].columns.split(' × ').includes(column));
}

function bodySupportForPattern(ctx) {
  const ownRoots = stableRootKeys(ctx, ctx.facts.dayStem, true);
  const sealRoots = Object.entries(ctx.facts.hidden).filter(([, rows]) =>
    ['正印', '偏印'].includes(rows[0]?.tenGod)).flatMap(([key, rows]) =>
    stableRootKeys(ctx, rows[0].stem).includes(key) ? [key] : []);
  return { ownRoots, sealRoots, supported: ownRoots.length >= 2
    || (ownRoots.length === 1 && sealRoots.some(key => key !== ownRoots[0])) };
}

function exposedWealthFeedsKilling(ctx) {
  if (!hiddenFactsIntegrity(ctx.facts).complete || ctx.sees('正官', '正印', '偏印')) return null;
  const wealth = ctx.visibleByGod('正财', '偏财');
  const kill = ctx.visibleByGod('七杀');
  if (wealth.length !== 1 || kill.length !== 1 || wealth[0].stem !== ctx.facts.monthHidden?.[0]?.stem
    || !stableRootKeys(ctx, wealth[0].stem).includes('month') || !stableRootKeys(ctx, kill[0].stem, true).length
    || ![wealth[0], kill[0]].every(star => exposedUnbound(ctx, star))
    || !stemGeneratesStem(wealth[0], kill[0]) || bodySupportForPattern(ctx).supported
    || ctx.strength?.status !== 'weak') return null;
  return { wealth: wealth[0], kill: kill[0], target: `stem:${kill[0].key}` };
}

function resolvesCompetingFailure(candidate, successes) {
  return candidate.kind === '败' && successes.some(hit =>
    (hit.ruledOutFailureIds ?? []).includes(candidate.id));
}

function resolvesProvisionalConflict(provisional, quality) {
  const items = provisional?.conflict?.items ?? [];
  if (items.length !== 1 || items[0].id !== 'conflict-shi-sha-vs-cai-sha') return false;
  if (provisional.conflict.family === '财') return (quality?.hits?.救应 ?? [])
    .some(hit => hit.evidenceScope === 'project_food_controls_same_kill' && hit.actionVerified === true);
  return provisional.conflict.family === '煞' && (quality?.hits?.成 ?? [])
    .some(hit => hit.evidenceScope === 'project_wealth_precedes_food_controls_kill');
}

// 规则表。每条：id / kind / patterns（适用格）/ 原句 / test。
// test 返回 true 表示命中；返回字符串表示命中并附带具体说明。
const RULES = [
  // ── 成 ────────────────────────────────────────────────
  {
    id: 'ZQ14-04',
    kind: '成',
    patterns: ['正印格'],
    source: { ...CLASSIC_SOURCE('论用神成败救应', 14),
      locator: 'knowledge/classics/sources/ziping-wz/chapter-014.txt:24',
      textLayer: '电子录文，正文与注文层级待核' },
    text: '官印逢伤，格之败也，然辛生戊月，年丙时壬，壬不能越戊克丙，而反能泄身为秀，是因败得成矣。',
    test: ctx => {
      const stems = ctx.facts.stems ?? {};
      const monthMain = ctx.facts.monthHidden?.[0]?.stem ?? null;
      const sourceExample = ctx.facts.dayStem === '辛' && monthMain === '戊'
        && stems.year === '丙' && stems.month === '戊' && stems.hour === '壬';
      const sameGodStructure = tenGod(ctx.facts.dayStem, monthMain) === '正印'
        && tenGod(ctx.facts.dayStem, stems.year) === '正官'
        && tenGod(ctx.facts.dayStem, stems.month) === '正印'
        && tenGod(ctx.facts.dayStem, stems.hour) === '伤官'
        && ctx.stemOvercomesGod('正印', '伤官')
        && ctx.stemOvercomesGod('伤官', '正官');
      if (!sameGodStructure) return null;
      return {
        candidate: true,
        verifiedCondition: true,
        evidenceScope: sourceExample ? 'classical_positional_example' : 'program_positional_analogy',
        ...(sourceExample ? {
          sourceDecision: { status: 'rescued',
            cause: '时干壬伤官克年干丙正官', action: '月干戊印居其间，按第14篇例式制壬存丙',
            scope: '仅判此篇所列的柱位救应；其他破因及全局层次另判。' },
        } : {}),
        verifiedSubconditions: [
          { condition: '月令本气为正印且月干正印透出', evidence: `${ctx.facts.monthBranch}月${monthMain}印、月干${stems.month}` },
          { condition: '年官、月印、时伤的柱位与克向', evidence: `年${stems.year}官—月${stems.month}印—日${ctx.facts.dayStem}—时${stems.hour}伤` },
        ],
        detail: `年${stems.year}正官、月${stems.month}正印、日${ctx.facts.dayStem}、时${stems.hour}伤官，且月印克时伤、时伤克年官；月印居两者之间。`,
        reason: sourceExample
          ? '本盘四干符合第14篇所举例式；印能否在全局实际护官仍须结合通根、刑冲及其他成败规则，不直接判成格。'
          : '本盘是按第14篇柱位与十神生克关系作同构类推，并非古籍明列原例；印能否实际护官仍须核通根、刑冲及全局，故不直接判成格。',
      };
    },
  },
  {
    id: 'ZQ14-05',
    kind: '成',
    patterns: ['阳刃格'],
    source: { ...CLASSIC_SOURCE('论用神成败救应', 14),
      locator: 'knowledge/classics/sources/ziping-wz/chapter-014.txt:24',
      textLayer: '电子录文，正文与注文层级待核' },
    text: '煞刃逢食，格之败也，然庚生酉月，年丙月丁，时上逢壬，则食神合官留煞，而官煞不杂，煞刃局清，是因败得成矣。',
    test: ctx => {
      const facts = ctx.facts;
      const stems = facts.stems ?? {};
      if (!facts.yangRenMonth
        || tenGod(facts.dayStem, stems.year) !== '七杀'
        || tenGod(facts.dayStem, stems.month) !== '正官'
        || tenGod(facts.dayStem, stems.hour) !== '食神') return null;
      const officerFoodCombine = (facts.relations ?? []).find(relation =>
        relation.type === '天干五合' && relation.field === 'stem'
        && relation.columns?.includes('月柱') && relation.columns?.includes('时柱')
        && relation.characters?.includes(stems.month)
        && relation.characters?.includes(stems.hour));
      if (!officerFoodCombine) return null;
      const sourceExample = facts.dayStem === '庚' && facts.monthBranch === '酉'
        && stems.year === '丙' && stems.month === '丁' && stems.hour === '壬';
      return {
        candidate: true,
        verifiedCondition: true,
        evidenceScope: sourceExample ? 'classical_positional_example' : 'program_positional_analogy',
        ...(sourceExample ? {
          sourceDecision: { status: 'rescued',
            cause: '阳刃格年丙七杀与月丁正官并透，另见时壬食神',
            action: '时壬合月丁，按第14篇例式合官留杀',
            scope: '只按庚日酉月、丙丁壬位置例式判本处取清；其他破因另判，五合不推为化。' },
        } : {}),
        verifiedSubconditions: [
          { condition: '月令阳刃、年七杀、月正官、时食神', evidence: `${facts.monthBranch}月；年${stems.year}、月${stems.month}、时${stems.hour}` },
          { condition: '时食神与月正官构成天干五合', evidence: `${officerFoodCombine.characters}（${officerFoodCombine.columns}）` },
        ],
        detail: `${facts.dayStem}日${facts.monthBranch}月，年${stems.year}七杀、月${stems.month}正官、时${stems.hour}食神；月官与时食见${officerFoodCombine.characters}五合。`,
        reason: sourceExample
          ? '符合第14篇所举干支角色与柱位例式；五合齐见尚不能证明官已合去、七杀独清及食神无碍，故只列待核路线。'
          : '按第14篇官食五合、留杀与月令阳刃关系作同构类推，并非原文逐字列举；合官去留和七杀制刃作用仍须核，故不直接判成格。',
      };
    },
  },
  {
    id: 'cheng-guan-cai-yin',
    kind: '成',
    patterns: ['正官格'],
    text: '官逢财印，又无刑冲破害，官格成也。',
    test: ctx => {
      const wealthAndSeal = ctx.hasAll('正财', '正印') || ctx.hasAll('正财', '偏印')
        || ctx.hasAll('偏财', '正印') || ctx.hasAll('偏财', '偏印');
      if (!wealthAndSeal) return null;
      const adverse = [...ctx.damaged, ...ctx.brokenOnly];
      const wealthEvidence = occurrencesByGod(ctx, '正财', '偏财').map(occurrenceName);
      const sealEvidence = occurrencesByGod(ctx, '正印', '偏印').map(occurrenceName);
      const clauseChecks = [
        { id: 'officer-pattern', requirement: '月令正官本格', status: 'present',
          evidence: occurrencesByGod(ctx, '正官').map(occurrenceName) },
        { id: 'wealth-present', requirement: '官逢财', status: 'present', evidence: wealthEvidence },
        { id: 'seal-present', requirement: '官逢印', status: 'present', evidence: sealEvidence },
        { id: 'month-without-adverse', requirement: '月支无刑冲破害',
          status: adverse.length ? 'absent' : 'present',
          evidence: adverse.map(item => `${item.type}（${item.columns}，${item.characters}）`) },
      ];
      if (adverse.length === 0) return {
        verifiedCondition: true,
        verifiedSubconditions: clauseChecks,
        detail: '盘面具备正官格主神、财印俱全，且月支未见刑冲破害；满足本条明列的成格条件。此条命中只表示该条文条件成立，仍须与其他成败、带忌及门派异说合并判断。',
      };
      const possibleRescue = ctx.branchCombos.map(item => item.name);
      return {
        candidate: true,
        verifiedSubconditions: clauseChecks,
        disposition: 'blocked_by_clause',
        affectedRelations: adverse.map(item => ({ type: item.type, columns: item.columns, characters: item.characters })),
        detail: `财印俱全，但原文“又无刑冲破害”条件遇到${adverse.map(item => `${item.type}（${item.columns ?? '柱位未明'}${item.characters ? `，${item.characters}` : ''}）`).join('、')}${possibleRescue.length ? `；另有会合候选（${possibleRescue.join('、')}），尚未证明能解同一关系` : '；未见月支参与的完整会合候选'}`,
        reason: '本条的无刑冲破害条件未能直接满足，故只记录受阻路线；须核关系是否实际损及官星，不能据此自动断格败。若有会合，仍须证明它针对同一破因并实际救应。',
        ...(possibleRescue.length ? { resolvableBy: ['jiu-xingchong-huihe'] } : {}),
      };
    },
  },
  {
    id: 'cheng-cai-sheng-guan',
    kind: '成',
    patterns: ['正财格', '偏财格'],
    text: '财生官旺……财格成也。',
    test: ctx => {
      // 第34篇第4段要求财旺生官，且身强、不透伤官、不混七煞。
      // 财→官五行生向可直接核对；旺度与身强不以程序比例冒充古法尺度。
      if (!ctx.has('正财', '偏财') || !ctx.has('正官')) return null;
      // 明确透出的伤官或七杀已违反专篇条件，不能继续作为正向成格路线候选。
      // 仅藏七杀的“混”义存在口径问题，保留候选但显式待核。
      const exposedHurting = ctx.visibleByGod('伤官').map(occurrenceName);
      const exposedSha = ctx.visibleByGod('七杀').map(occurrenceName);
      if (exposedHurting.length || exposedSha.length) return {
        rejected: true,
        detail: `财格虽见财官，但${[
          exposedHurting.length ? `伤官透于${exposedHurting.join('、')}` : null,
          exposedSha.length ? `七杀透于${exposedSha.join('、')}` : null,
        ].filter(Boolean).join('，')}；本条“不透伤官、不混七煞”条件未满足。`,
        verifiedSubconditions: [
          { id: 'wealth-present', requirement: '见财', status: 'present',
            evidence: occurrencesByGod(ctx, '正财', '偏财').map(occurrenceName) },
          { id: 'officer-present', requirement: '见正官', status: 'present',
            evidence: occurrencesByGod(ctx, '正官').map(occurrenceName) },
          { id: 'no-exposed-hurting-officer', requirement: '不透伤官',
            status: exposedHurting.length ? 'absent' : 'present', evidence: exposedHurting },
          { id: 'no-mixed-seven-killings', requirement: '不混七煞',
            status: exposedSha.length ? 'absent' : 'undetermined', evidence: exposedSha,
            reason: exposedSha.length ? null : '未透七杀时仍需核藏七杀的混杂口径' },
        ],
      };
      const wealth = occurrencesByGod(ctx, '正财', '偏财');
      const officers = occurrencesByGod(ctx, '正官');
      const routes = generationPairs(wealth, officers);
      const hiddenSha = ctx.hiddenByGod('七杀').length > 0;
      if (!hiddenSha && !ctx.sees('劫财') && hiddenFactsIntegrity(ctx.facts).complete
        && ctx.visibleControlPairs(['正财', '偏财'], ['正印', '偏印']).length === 0) {
        const body = bodySupportForPattern(ctx);
        const official = ctx.visibleByGod('正官');
        const monthWealth = ctx.facts.monthHidden?.[0];
        const roots = official.length === 1 ? stableRootKeys(ctx, official[0].stem, true) : [];
        const monthRoot = monthWealth && stableRootKeys(ctx, monthWealth.stem).includes('month');
        const wealthStems = ctx.visibleByGod('正财', '偏财');
        const cleanWealth = wealthStems.every(item => item.stem === monthWealth?.stem && exposedUnbound(ctx, item));
        const visiblePeers = ctx.visibleByGod('比肩');
        const peerControls = ctx.visibleControlPairs(['正官'], ['比肩']);
        const peersControlled = visiblePeers.every(peer => peerControls.some(({ to }) => to.key === peer.key))
          && Object.entries(ctx.facts.hidden).every(([key, rows]) => key === 'day'
            || !['比肩', '劫财'].includes(rows[0]?.tenGod));
        if (monthRoot && cleanWealth && official.length === 1 && roots.length && exposedUnbound(ctx, official[0])
          && body.supported && ctx.strength?.status !== 'weak' && ['正财', '偏财'].includes(monthWealth.tenGod)
          && stemGeneratesStem(monthWealth, official[0])) return {
          verifiedCondition: true, evidenceScope: 'project_wealth_officer_rooted',
          ruledOutFailureIds: ['ZQ34-06', ...(peersControlled ? ['bai-cai-qing-bi-zhong'] : [])],
          detail: '财掌月令并有稳定本根，生唯一透出的有根官星。日主有稳定根和独立扶身支；全盘无杀、无透伤或透劫，按项目充分条件认定财旺生官。',
          absenceRequirements: ['伤官'], absenceScope: 'exposed',
          verifiedSubconditions: [
            { id: 'wealth-officer-usable', requirement: '月令财生透官且官有稳定根', status: 'present', evidence: roots.map(key => POSITION_COLUMNS[key]) },
            { id: 'body-strong', requirement: '日主承载的项目充分条件', status: 'present', evidence: [...body.ownRoots, ...body.sealRoots].map(key => POSITION_COLUMNS[key]) },
            ...(peersControlled ? [{ id: 'officer-checks-exposed-peers', requirement: '盘中同类明干有官制，地支本气无比劫专势',
              status: 'present', evidence: peerControls.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) }] : []),
          ],
        };
      }
      return {
        candidate: true,
        absenceRequirements: ['伤官', '七杀'],
        absenceScope: 'exposed',
        detail: `${routes.length ? `财生官五行生向已核：${routes.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`).join('；')}` : '财与正官并见，但未核出财生官的五行生向'}；财旺、官旺、身强仍未判；未见伤官透干；${hiddenSha ? '另有藏七杀，“不混七杀”的透藏口径待定' : '未见七杀事实'}。`,
        reason: '第34篇财旺生官贵局另要求身强、不透伤官、不混七杀；透伤官或透七杀时不列此路线，藏七杀是否算混仍待核。程序旺衰标签未经本篇例证校准，不能单独否决候选；财官旺度与实际相生亦待核。',
        verifiedSubconditions: [
          { id: 'wealth-present', requirement: '见财', status: 'present', evidence: wealth.map(occurrenceName) },
          { id: 'officer-present', requirement: '见正官', status: 'present', evidence: officers.map(occurrenceName) },
          { id: 'wealth-generates-officer', requirement: '财生官五行方向', status: routes.length ? 'present' : 'absent', evidence: routes.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'wealth-actually-supports-officer', requirement: '财实际生助官星并承接财格主线', status: 'undetermined' },
          { id: 'wealth-and-officer-prosperity', requirement: '财旺官旺', status: 'undetermined', ruleNature: 'classical_qualitative_term', classicalCutoff: null },
          { id: 'body-strong', requirement: '身强', status: 'undetermined', strengthStatus: ctx.strength?.status ?? 'missing', ruleNature: 'classical_qualitative_term', classicalCutoff: null },
          { id: 'no-exposed-hurting-officer', requirement: '不透伤官', status: 'present', evidence: [] },
          { id: 'no-mixed-seven-killings', requirement: '不混七煞', status: hiddenSha ? 'undetermined' : 'present', evidence: hiddenSha ? ctx.hiddenByGod('七杀').map(occurrenceName) : [] },
        ],
        resolvableBy: ['核财是否得旺及财生官主线', '核日主身强的篇内判据', '裁定藏七杀是否属于“不混七煞”所禁之混'],
      };
    },
  },
  {
    id: 'cheng-cai-shi-sheng',
    kind: '成',
    patterns: ['正财格', '偏财格'],
    text: '或财逢食生而身强带比，财格成也。',
    test: ctx => {
      if (!ctx.has('食神') || !ctx.has('比肩', '劫财')) return null;
      // 第34篇第5段补充“不露官”。已经透出的正官与此贵局条件直接冲突；
      // 藏官不是“露官”，单独说明，不将藏透混为一谈。
      if (!ctx.has('正财', '偏财')) return null;
      const exposedOfficer = ctx.visibleByGod('正官').map(occurrenceName);
      if (exposedOfficer.length) return {
        rejected: true,
        detail: `食神、比劫、财星虽见，但正官透于${exposedOfficer.join('、')}，本条“不露官”未满足。`,
        verifiedSubconditions: [
          { id: 'food-present', requirement: '见食神', status: 'present',
            evidence: occurrencesByGod(ctx, '食神').map(occurrenceName) },
          { id: 'wealth-present', requirement: '见财', status: 'present',
            evidence: occurrencesByGod(ctx, '正财', '偏财').map(occurrenceName) },
          { id: 'peer-present', requirement: '带比劫', status: 'present',
            evidence: occurrencesByGod(ctx, '比肩', '劫财').map(occurrenceName) },
          { id: 'no-exposed-officer', requirement: '不露官', status: 'absent', evidence: exposedOfficer },
        ],
      };
      // “身强”是原文条件，但未经本篇校准的程序旺衰标签不能作为硬排除。
      const food = occurrencesByGod(ctx, '食神');
      const wealth = occurrencesByGod(ctx, '正财', '偏财');
      const routes = generationPairs(food, wealth);
      const visiblePeers = ctx.visibleByGod('比肩', '劫财');
      const peerPositions = [...new Set(visiblePeers.map(item => item.key))];
      const peerLabels = { year: '年干', month: '月干', day: '日干', hour: '时干' };
      return {
        candidate: true,
        absenceRequirements: ['正官'],
        absenceScope: 'exposed',
        detail: `${routes.length ? `食神生财五行生向已核：${routes.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`).join('；')}` : '见食神与财，但未核出食神生财的五行生向'}；${ctx.strength?.status === 'strong' ? '旺衰模块标记身强（未经本篇例证校准）' : '身强尚未确认'}；未见正官透干${ctx.has('正官') ? '，另有藏官，不等同“露官”' : ''}；比劫透干柱位${peerPositions.length ? peerPositions.map(key => peerLabels[key] ?? key).join('、') : '未见'}，原文“略带一位”的计数口径待核。`,
        reason: '原文要求“财逢食生、身强、不露官、略带一位比劫”；正官透干时不进入这一路。程序旺衰标签、比劫数量口径及食神实际生财链均未按本篇命例校准，身弱标签也不作硬排除，因此只列候选。',
        verifiedSubconditions: [
          { id: 'food-generates-wealth', requirement: '食神生财五行方向', status: routes.length ? 'present' : 'absent', evidence: routes.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'food-actually-supports-wealth', requirement: '食神实际生助财星并承接财格主线', status: 'undetermined' },
          { id: 'body-strong', requirement: '身强', status: 'undetermined', strengthStatus: ctx.strength?.status ?? 'missing', ruleNature: 'classical_qualitative_term', classicalCutoff: null },
          { id: 'peer-present', requirement: '带比劫', status: 'present', evidence: ['比肩', '劫财'].filter(name => ctx.has(name)) },
          { id: 'no-exposed-officer', requirement: '不露官', status: 'present' },
          { id: 'one-peer', requirement: '略带一位比劫',
            status: visiblePeers.length === 1 ? 'exposed_count_present' : visiblePeers.length > 1 ? 'exposed_count_conflicts' : 'undetermined',
            exposedPeerCount: visiblePeers.length,
            evidence: visiblePeers.map(occurrenceName),
            note: '只核透干数量；“略带”是否兼藏干及旺度仍未定，不以此单项裁格成败。',
            ruleNature: 'classical_qualitative_term', classicalCutoff: null },
        ],
        resolvableBy: ['核财用食生的作用链及是否为本格主线', '核身强的篇内判据', '核“略带一位比劫”的透藏与计数口径'],
      };
    },
  },
  {
    id: 'cheng-cai-yin-tie',
    kind: '成',
    patterns: ['正财格', '偏财格'],
    text: '或财格透印而位置妥贴，两不相克，财格成也。',
    test: ctx => {
      const wealth = ctx.visibleByGod('正财', '偏财');
      const seals = ctx.visibleByGod('正印', '偏印');
      if (wealth.length === 0 || seals.length === 0) return null;
      const positions = { year: 0, month: 1, day: 2, hour: 3 };
      const label = { year: '年干', month: '月干', day: '日干', hour: '时干' };
      const wealthStems = new Set(wealth.map(item => item.stem));
      const sealStems = new Set(seals.map(item => item.stem));
      const directConflicts = ctx.relations.filter(relation => relation.field === 'stem'
        && relation.type === '天干相克'
        && ((wealthStems.has(relation.characters[0]) && sealStems.has(relation.characters[1]))
          || (sealStems.has(relation.characters[0]) && wealthStems.has(relation.characters[1]))));
      const describe = items => items.map(item => `${label[item.key] ?? item.key}${item.stem}${item.tenGod}`);
      const inBetween = [];
      for (const yin of seals) for (const cai of wealth) {
        const low = Math.min(positions[yin.key], positions[cai.key]);
        const high = Math.max(positions[yin.key], positions[cai.key]);
        const middle = ctx.facts.visible.filter(item => positions[item.key] > low && positions[item.key] < high);
        if (middle.length) inBetween.push(...middle.map(item => `${label[item.key]}${item.stem}${item.tenGod}`));
      }
      const uniqueMiddle = [...new Set(inBetween)];
      const allowedMiddleGods = new Set(['比肩', '劫财', '正官']);
      const sourceExampleRoutes = [];
      for (const seal of seals.filter(item => item.key === 'year')) {
        for (const cai of wealth.filter(item => item.key === 'hour')) {
          const between = ctx.facts.visible.filter(item =>
            positions[item.key] > positions[seal.key] && positions[item.key] < positions[cai.key]);
          if (between.length > 0 && between.every(item => allowedMiddleGods.has(item.tenGod))) {
            sourceExampleRoutes.push({ seal, cai, between });
          }
        }
      }
      const officers = ctx.visibleByGod('正官');
      const viaOfficer = sourceExampleRoutes.find(({ seal, cai, between }) => between.length === 1
        && between[0].tenGod === '正官' && officers.length === 1 && stemGeneratesStem(cai, officers[0])
        && stemGeneratesStem(officers[0], seal) && STEM_ELEMENT[ctx.facts.monthHidden?.[0]?.stem] === STEM_ELEMENT[cai.stem]
        && [seal, cai, officers[0]].every(star => exposedUnbound(ctx, star)
          && stableRootKeys(ctx, star.stem, true).length > 0));
      if (viaOfficer && hiddenFactsIntegrity(ctx.facts).complete && !ctx.sees('伤官', '七杀')
        && wealth.length === 1 && seals.length === 1) return {
        verifiedCondition: true, evidenceScope: 'project_wealth_and_seal_mediated_by_officer',
        detail: `时财${viaOfficer.cai.stem}生居中的月官${officers[0].stem}，再生年印${viaOfficer.seal.stem}，三干均有稳定同类根且不受合；按隔官取财印不相碍。`,
        verifiedSubconditions: [{ id: 'officer-mediates-wealth-and-seal', requirement: '财官印依位相承',
          status: 'present', evidence: [occurrenceName(viaOfficer.cai), occurrenceName(officers[0]), occurrenceName(viaOfficer.seal)] }],
      };
      return {
        candidate: true,
        detail: `透财（${describe(wealth).join('、')}）与透印（${describe(seals).join('、')}）${directConflicts.length
          ? `之间见直接相克关系（${directConflicts.map(item => item.label).join('、')}）`
          : '未见两类透干之间的直接相克关系'}；柱间透干${uniqueMiddle.length ? `有${uniqueMiddle.join('、')}` : '无'}。`,
        verifiedSubconditions: sourceExampleRoutes.map(({ seal, cai, between }) => ({
          id: 'wealth-seal-separated-by-peer-or-officer',
          status: 'source_example_structure',
          evidence: `年干${seal.stem}${seal.tenGod}、时干${cai.stem}${cai.tenGod}，中隔${between.map(item => `${item.stem}${item.tenGod}`).join('、')}`,
          sourceQuote: '如年干透印，时干透财，中隔比劫，则不相碍；隔官星则为财旺生官，亦不相碍。',
          scope: '仅确认第10篇所举隔位结构；不把它外推为所有柱距的通则，也不单独确认财印作用或整格成立。',
        })),
        reason: '第10篇第3段以年干透印、时干透财，中隔比劫或官星为不相碍之例；此处仅列透干位置与直接相克事实，不把该例扩成普遍距离规则。「位置妥贴」仍须结合原局作用由人复核，故本条保留候选，不计格成。',
      };
    },
  },
  {
    id: 'ZQ34-10',
    kind: '成',
    patterns: ['正财格', '偏财格'],
    source: CLASSIC_SOURCE('论财', 34),
    text: '有用食而兼用印者，食与印两不相碍，或有暗官而去食护官，皆贵格也。',
    test: ctx => {
      const food = ctx.visibleByGod('食神');
      const seals = ctx.visibleByGod('正印', '偏印');
      const hiddenOfficer = ctx.has('正官') && !ctx.sees('正官');
      const foodSealPairs = [];
      for (const foodItem of food) for (const seal of seals) {
        const order = { year: 0, month: 1, day: 2, hour: 3 };
        const between = ctx.facts.visible
          .filter(item => item.key !== foodItem.key && item.key !== seal.key
            && order[item.key] > Math.min(order[foodItem.key], order[seal.key])
            && order[item.key] < Math.max(order[foodItem.key], order[seal.key]))
          .map(item => `${item.key}干${item.stem}${item.tenGod}`);
        const stemClashes = ctx.relations.filter(item => item.field === 'stem'
          && item.type === '天干相克'
          && ((item.label?.startsWith(`${seal.stem}克${foodItem.stem}`))
            || item.label?.startsWith(`${foodItem.stem}克${seal.stem}`)));
        foodSealPairs.push({ foodItem, seal, between, stemClashes });
      }
      const hiddenOfficerRoute = hiddenOfficer && food.length > 0 && seals.length > 0
        && seals.some(seal => ctx.stemOvercomesGod(seal.tenGod, '食神'));
      if (foodSealPairs.length === 0 && !hiddenOfficerRoute) return null;
      const monthWealth = ctx.facts.monthHidden?.[0];
      const intactHiddenOfficers = ctx.hiddenByGod('正官').filter(star => stableRootKeys(ctx, star.stem).includes(star.key));
      const sealFood = ctx.visibleControlPairs(['正印', '偏印'], ['食神']);
      const onlySeal = seals[0];
      const onlyFood = food[0];
      const protectedOfficer = intactHiddenOfficers[0];
      const sourceDecision = hiddenOfficerRoute && hiddenFactsIntegrity(ctx.facts).complete
        && seals.length === 1 && food.length === 1 && sealFood.length === 1
        && intactHiddenOfficers.length === 1 && !ctx.sees('伤官', '七杀') && protectedOfficer
        && ['正财', '偏财'].includes(monthWealth?.tenGod) && stableRootKeys(ctx, monthWealth.stem).includes('month')
        && [onlySeal, onlyFood].every(star => exposedUnbound(ctx, star))
        && stableRootKeys(ctx, onlySeal.stem).length > 0
        && controlDirectionPairs([onlyFood], [protectedOfficer]).length === 1
        && ctx.visibleControlPairs(['正财', '偏财'], ['正印', '偏印']).length === 0
        ? { status: 'rescued', cause: `${occurrenceName(onlyFood)}克${occurrenceName(protectedOfficer)}`,
          action: `${occurrenceName(onlySeal)}有同干根且克同一食神，暗官根未见冲破；保留月令财`,
          scope: '按第34篇“去食护官”核这一处项目充分条件；不推断整体财印作用或格局等级。' }
        : null;
      const labels = { year: '年干', month: '月干', day: '日干', hour: '时干' };
      const paths = [];
      if (foodSealPairs.length) paths.push(...foodSealPairs.map(({ foodItem, seal, between, stemClashes }) =>
        `${labels[foodItem.key]}${foodItem.stem}食神与${labels[seal.key]}${seal.stem}${seal.tenGod}同透，柱间${between.length ? `有${between.join('、')}` : '无其他透干'}；干克记录${stemClashes.length ? stemClashes.map(item => item.label).join('、') : '未见'}，是否“两不相碍”待核`));
      if (hiddenOfficerRoute) paths.push('盘中见藏正官，且透印与透食神间存在印克食关系候选；是否构成“去食护官”仍待核');
      return {
        candidate: true,
        ...(sourceDecision ? { sourceDecision } : {}),
        detail: paths.join('；'),
        verifiedSubconditions: [
          { id: 'food-and-seal-exposed', requirement: '食神与印同透',
            status: foodSealPairs.length ? 'present' : 'absent',
            evidence: foodSealPairs.map(({ foodItem, seal }) => `${labels[foodItem.key]}${foodItem.stem}与${labels[seal.key]}${seal.stem}`) },
          { id: 'food-and-seal-not-obstructing', requirement: '食与印两不相碍', status: 'undetermined' },
          { id: 'hidden-officer-present', requirement: '另一路有暗官',
            status: hiddenOfficer ? 'present' : 'absent',
            evidence: ctx.hiddenByGod('正官').map(occurrenceName) },
          { id: 'seal-removes-food-protects-officer', requirement: '去食护暗官的项目充分条件',
            status: sourceDecision ? 'present' : 'undetermined' },
        ],
        reason: '第34篇区分“食印两不相碍”与“有暗官而去食护官”两路。本条只检索透藏与干支关系，不把柱距、克向或同见直接认作实际不碍/去食护官，故只列候选。',
        resolvableBy: ['核食印是否实际相碍及柱间关系', '核暗官是否确由印去食护官', '复核财格取用主线'],
      };
    },
  },
  {
    id: 'ZQ34-07',
    kind: '成',
    patterns: ['正财格', '偏财格'],
    source: CLASSIC_SOURCE('论财', 34),
    text: '有财格佩印者，盖孤财不贵，佩印帮身，即印取贵。',
    test: ctx => {
      if (!ctx.has('正财', '偏财') || !ctx.sees('正印', '偏印')) return null;
      const seals = ctx.visibleByGod('正印', '偏印');
      const labels = { year: '年干', month: '月干', day: '日干', hour: '时干' };
      const sealPositions = seals.map(item => `${labels[item.key] ?? item.key}${item.stem}${item.tenGod}`);
      const bodyLabel = ctx.strength?.label ?? ctx.strength?.status ?? '未判';
      return {
        candidate: true,
        detail: `财格见透印（${sealPositions.join('、')}）；旺衰模块标记日主${bodyLabel}。本条核到“财格、透印”结构，未判“孤财”及印是否实际帮身。`,
        verifiedSubconditions: [
          { id: 'wealth-present', requirement: '财格见财', status: 'present',
            evidence: occurrencesByGod(ctx, '正财', '偏财').map(occurrenceName) },
          { id: 'seal-exposed', requirement: '佩印透干', status: 'present', evidence: seals.map(occurrenceName) },
          { id: 'wealth-isolated', requirement: '孤财', status: 'undetermined' },
          { id: 'seal-helps-body', requirement: '印实际帮身取贵', status: 'undetermined',
            strengthStatus: ctx.strength?.status ?? 'missing' },
        ],
        reason: '第34篇“财格佩印”侧重印帮身，和第10篇财印透干、位置妥贴的条件不同。孤财与帮身作用未核，旺衰模块标签不作古法定论，因此只列独立候选，不计格成。',
        resolvableBy: ['核财星是否孤弱及印是否实际帮身', '与财印并透、位置妥贴路线分别核对'],
      };
    },
  },
  {
    id: 'ZQ34-13',
    kind: '成',
    patterns: ['正财格', '偏财格'],
    source: CLASSIC_SOURCE('论财', 34),
    text: '财不甚旺而比强，略露一位伤官以化之；财旺无劫而透伤，反为不利。',
    test: ctx => {
      const wealth = ctx.visibleByGod('正财', '偏财');
      const peer = ctx.visibleByGod('比肩', '劫财');
      const hurtingOfficer = ctx.visibleByGod('伤官');
      if (wealth.length === 0 || peer.length === 0 || hurtingOfficer.length === 0) return null;
      const labels = { year: '年干', month: '月干', day: '日干', hour: '时干' };
      const locate = items => items.map(item => `${labels[item.key] ?? item.key}${item.stem}`).join('、');
      const hurtToWealth = generationPairs(hurtingOfficer, wealth);
      return {
        candidate: true,
        detail: `透财（${locate(wealth)}）、透比劫（${locate(peer)}）、透伤官（${locate(hurtingOfficer)}）同见，呈现“比强、伤官化劫生财”待核结构；伤官透出${hurtingOfficer.length}位。财“不甚旺”、比劫“强”及“略露一位”的古法尺度尚未判。`,
        verifiedSubconditions: [
          { id: 'wealth-peer-hurt-exposed', requirement: '财、比劫、伤官同透', status: 'present',
            evidence: [...wealth, ...peer, ...hurtingOfficer].map(occurrenceName) },
          { id: 'hurt-generates-wealth', requirement: '伤官生财方向',
            status: hurtToWealth.length ? 'present' : 'undetermined',
            evidence: hurtToWealth.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'one-hurting-star', requirement: '略露一位伤官',
            status: hurtingOfficer.length === 1 ? 'present' : 'undetermined',
            exposedCount: hurtingOfficer.length, scope: '仅透干计数，古法“略露”仍待核' },
          { id: 'wealth-not-too-prosperous-peer-strong', requirement: '财不甚旺而比强',
            status: 'undetermined', ruleNature: 'classical_qualitative_term' },
          { id: 'hurt-transforms-robbery', requirement: '伤官实际化劫存财', status: 'undetermined' },
        ],
        reason: '《子平真诠·论财》第13—14段区分“财不甚旺而比强，用一位伤官化劫”与“财旺无劫而透伤反不利”。本条只在财、比劫、伤官均透时列前一路结构候选；不把三者共见当作伤官实际化劫生财，也不按程序计数替代“略露一位”。',
        resolvableBy: ['核财是否不甚旺、比劫是否强', '核伤官透出数量是否符合“略露一位”', '核伤官化劫生财的实际作用链', '与财旺无劫透伤的不利路径区分'],
      };
    },
  },
  {
    id: 'cheng-yin-qing-sha',
    kind: '成',
    patterns: ['正印格', '偏印格'],
    ruleNature: 'program_heuristic',
    text: '印轻逢煞，印格成也。',
    test: ctx => {
      if (!ctx.has('七杀') || !ctx.has('正印', '偏印')) return null;
      const zhengYinWeight = ctx.weightOf('正印');
      const pianYinWeight = ctx.weightOf('偏印');
      const sealWeight = zhengYinWeight + pianYinWeight;
      return {
        candidate: true,
        detail: `盘面事实：${ctx.describeGods('七杀', '正印', '偏印')}。是否符合原文“印轻”未判；程序权重只作参考，不是古法轻重结论。`,
        reason: '原文要求“印轻逢煞”；先确认印与七杀均存在。程序权重没有古籍明文对应尺度，不能据此自动判轻重，故只列候选，不计格成。',
        verifiedSubconditions: [
          { id: 'seal-present', requirement: '见印', status: 'present', evidence: ['正印', '偏印'].filter(name => ctx.has(name)) },
          { id: 'sha-present', requirement: '逢煞', status: 'present', evidence: ['七杀'] },
          { id: 'seal-lightness', requirement: '印轻', status: 'undetermined', programWeight: sealWeight,
            legacyProgramThreshold: 1.5, ruleNature: 'program_heuristic', classicalCutoff: null },
        ],
      };
    },
  },
  {
    id: 'cheng-yin-gen-qing-tou-sha',
    kind: '成',
    patterns: ['正印格', '偏印格'],
    text: '印绶根轻，透煞为助，煞能成格也。',
    source: CLASSIC_SOURCE('论四凶神能成格', 20),
    sourceReferences: [{ ...CLASSIC_SOURCE('论四凶神能成格', 20),
      ruleId: 'ZQ20-A01', textLayer: '电子录文候选，原著与注文未校定',
      quote: '如印绶根轻，透煞为助，煞能成格也。' }],
    test: ctx => {
      const killing = ctx.visibleByGod('七杀');
      const seals = occurrencesByGod(ctx, '正印', '偏印');
      if (!killing.length || !seals.length) return null;
      const killingToSeal = generationPairs(killing, seals);
      return {
        candidate: true,
        detail: `印格见透七杀（${killing.map(occurrenceName).join('、')}）及印（${seals.map(occurrenceName).join('、')}）；${killingToSeal.length ? '杀生印方向可见' : '杀生印方向未证'}。印根是否轻、七杀是否实际为助未判。`,
        reason: '“印绶根轻”与“透煞为助”是两项必要条件；不得把透杀、印共见直接累计为格成。',
        verifiedSubconditions: [
          { id: 'seal-present', requirement: '印绶格见印', status: 'present', evidence: seals.map(occurrenceName) },
          { id: 'kill-exposed', requirement: '七杀透干', status: 'present', evidence: killing.map(occurrenceName) },
          { id: 'seal-root-light', requirement: '印根轻', status: 'undetermined',
            evidence: ctx.hiddenByGod('正印', '偏印').map(occurrenceName) },
          { id: 'kill-generates-seal', requirement: '七杀生印方向',
            status: killingToSeal.length ? 'present' : 'undetermined',
            evidence: killingToSeal.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'kill-actually-helps', requirement: '透杀实际扶印并改善格局', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'cheng-shi-dai-sha-ling-xiao',
    kind: '成',
    patterns: ['食神格'],
    text: '食神带煞，灵枭得用，枭能成格也。',
    source: CLASSIC_SOURCE('论四凶神能成格', 20),
    sourceReferences: [{ ...CLASSIC_SOURCE('论四凶神能成格', 20),
      ruleId: 'ZQ20-A03', textLayer: '电子录文候选；“灵枭”字形未校',
      quote: '食神带煞，灵枭得用，枭能成格也。' }],
    test: ctx => {
      const foods = occurrencesByGod(ctx, '食神');
      const killings = occurrencesByGod(ctx, '七杀');
      const xiaos = occurrencesByGod(ctx, '偏印');
      if (!foods.length || !killings.length || !xiaos.length) return null;
      const foodToKill = controlDirectionPairs(ctx.visibleByGod('食神'), killings);
      const xiaoToFood = controlDirectionPairs(ctx.visibleByGod('偏印'), ctx.visibleByGod('食神'));
      return {
        candidate: true,
        detail: `食神（${foods.map(occurrenceName).join('、')}）、七杀（${killings.map(occurrenceName).join('、')}）与偏印（${xiaos.map(occurrenceName).join('、')}）同盘；是否属于录文“灵枭得用”尚未校定。`,
        reason: '电子录文“灵枭”字形与句义未校，不可擅改为枭神夺食或认定枭已得用；食神、七杀、偏印共见仅列结构候选。',
        verifiedSubconditions: [
          { id: 'food-and-kill', requirement: '食神带七杀', status: 'present',
            evidence: [...foods, ...killings].map(occurrenceName) },
          { id: 'xiao-present', requirement: '偏印透藏事实', status: 'present', evidence: xiaos.map(occurrenceName) },
          { id: 'food-controls-kill', requirement: '食神克七杀的可见方向',
            status: foodToKill.length ? 'present' : 'undetermined',
            evidence: foodToKill.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'xiao-controls-food', requirement: '偏印克食神的可见方向',
            status: xiaoToFood.length ? 'present' : 'undetermined',
            evidence: xiaoToFood.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'ling-xiao-text', requirement: '“灵枭”原字与所指作用', status: 'undetermined' },
          { id: 'xiao-actually-useful', requirement: '偏印在该食煞结构中实际得用', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'cheng-guan-yin',
    kind: '成',
    patterns: ['正印格', '偏印格'],
    text: '或官印双全，印格成也。',
    test: ctx => {
      const officers = occurrencesByGod(ctx, '正官');
      const seals = occurrencesByGod(ctx, '正印', '偏印');
      if (!officers.length || !seals.length) return null;
      return {
        verifiedCondition: true,
        evidenceScope: 'source_stated_coexistence',
        verifiedSubconditions: [
          { id: 'officer-present', requirement: '印格见正官', status: 'present',
            evidence: officers.map(occurrenceName) },
          { id: 'seal-present', requirement: '印格见印', status: 'present',
            evidence: seals.map(occurrenceName) },
        ],
        detail: `印格见官印双全：正官（${officers.map(occurrenceName).join('、')}），印星（${seals.map(occurrenceName).join('、')}），对应原文“或官印双全，印格成也”。此条只核官印俱见，不替代印格纯杂、相神得力及全局成败判断。`,
      };
    },
  },
  {
    id: 'cheng-shen-yin-liang-wang',
    kind: '成',
    patterns: ['正印格', '偏印格'],
    ruleNature: 'program_heuristic',
    text: '或身印两旺而用食伤泄气，印格成也。',
    test: ctx => {
      const sealWeight = ctx.weightOf('正印') + ctx.weightOf('偏印');
      if (!ctx.has('食神', '伤官') || !ctx.has('正印', '偏印')) return null;
      if (rootedBodySealWithOutput(ctx)) return null;
      return {
        candidate: true,
        detail: `盘面事实：${ctx.describeGods('正印', '偏印', '食神', '伤官')}；旺衰模块标记日主${ctx.strength?.status ?? '未判'}。原文“身印两旺”“用食伤泄气”均未据本篇标准核定。`,
        reason: '原文要求“身印两旺而用食伤泄气”。程序权重及旺衰标签未经本篇命例校准，不能据此排除候选，也不能确认两旺、食伤为用或泄气作用链，故只列候选。',
        verifiedSubconditions: [
          { id: 'seal-present', requirement: '见印', status: 'present', evidence: ['正印', '偏印'].filter(name => ctx.has(name)) },
          { id: 'output-present', requirement: '见食伤', status: 'present', evidence: ['食神', '伤官'].filter(name => ctx.has(name)) },
          { id: 'body-and-seal-prosperity', requirement: '身印两旺', status: 'undetermined', strengthStatus: ctx.strength?.status ?? 'missing', programWeight: sealWeight, ruleNature: 'program_heuristic' },
          { id: 'output-as-use-and-drain', requirement: '用食伤泄气', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'ZQ10-ROOTED-BODY-SEAL-USES-OUTPUT',
    kind: '成',
    ruleNature: 'project_condition',
    patterns: ['正印格', '偏印格'],
    source: { ...CLASSIC_SOURCE('论用神成败救应', 10), locator: 'knowledge/classics/sources/ziping-wz/chapter-010.txt:18' },
    text: '或身印两旺而用食伤泄气，印格成也。',
    test: ctx => {
      const result = rootedBodySealWithOutput(ctx);
      if (!result) return null;
      const { ownRoots, sealRoots, output, outputRoots } = result;
      const label = keys => keys.map(key => POSITION_COLUMNS[key]).join('、');
      const outputEvidence = `${occurrenceName(output)}在${label(outputRoots)}有同干稳根，日干${ctx.facts.dayStem}生此食伤`;
      return {
        verifiedCondition: true, evidenceScope: 'project_rooted_body_seal_uses_output',
        ruledOutFailureIds: ['bai-yin-qing-cai'],
        detail: `日主同干本气在${label(ownRoots)}，见透比劫；印在${label(sealRoots)}本气稳固。${outputEvidence}；食伤独透无合绊，印不透，财官杀不竞透，取食伤泄身。`,
        reason: '项目仅以日坐及另一支同干本气、月令及另一支本气印等明确根气事实作本条充分条件，轻重异说另判。',
        verifiedSubconditions: [
          { id: 'body-rooted-in-own-qi', requirement: '日坐与另一支有日主同干本气稳根', status: 'present', evidence: [label(ownRoots)] },
          { id: 'seal-rooted-in-season', requirement: '月令与另一支本气印未受刑冲害破', status: 'present', evidence: [label(sealRoots)] },
          { id: 'output-as-use-and-drain', requirement: '有根透食伤泄同一日主，印财官杀未透干争用', status: 'present', evidence: [outputEvidence] },
        ],
      };
    },
  },
  {
    id: 'cheng-yin-duo-cai',
    kind: '成',
    patterns: ['正印格', '偏印格'],
    ruleNature: 'program_heuristic',
    text: '或印多逢财而财透根轻，印格成也。',
    test: ctx => {
      const sealWeight = ctx.weightOf('正印') + ctx.weightOf('偏印');
      // 原文明确说「财透根轻」；藏财不能冒充这一路的必要条件。
      if (!ctx.sees('正财', '偏财') || !ctx.has('正印', '偏印')) return null;
      const narrow = lightWealthAgainstRootedSeal(ctx);
      if (narrow && narrow.wealthFeeders.length === 0) return null;
      return {
        candidate: true,
        detail: `盘面事实：${ctx.describeGods('正财', '偏财', '正印', '偏印')}；财根轻重及“印多”未判。`,
        reason: '原文要求“印多”且“财透根轻”；程序权重不等于古法印多，本条亦未核财根轻重与用财作用。无论程序印权重高低，均只列候选，不作硬性排除。',
        verifiedSubconditions: [
          { id: 'wealth-exposed', requirement: '财透', status: 'present' },
          { id: 'seal-present', requirement: '见印', status: 'present', evidence: ['正印', '偏印'].filter(name => ctx.has(name)) },
          { id: 'seal-many', requirement: '印多', status: 'undetermined', programWeight: sealWeight, legacyProgramThreshold: 2, ruleNature: 'program_heuristic', classicalCutoff: null },
          { id: 'wealth-root-light', requirement: '财透根轻', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'ZQ10-YIN-ROOTED-LIGHT-WEALTH',
    kind: '成',
    ruleNature: 'project_condition',
    patterns: ['正印格', '偏印格'],
    source: { ...CLASSIC_SOURCE('论用神成败救应', 10), locator: 'knowledge/classics/sources/ziping-wz/chapter-010.txt:18' },
    text: '或印多逢财而财透根轻，印格成也。',
    test: ctx => {
      const result = lightWealthAgainstRootedSeal(ctx);
      if (!result || result.wealthFeeders.length > 0) return null;
      const { wealth, root, monthSeal, sealRoots } = result;
      const roots = sealRoots.map(key => POSITION_COLUMNS[key]);
      return {
        verifiedCondition: true, evidenceScope: 'project_rooted_seal_light_wealth',
        ruledOutFailureIds: ['bai-yin-qing-cai'],
        detail: `月令印${monthSeal.stem}及${roots.filter(position => position !== '月柱').join('、')}同干本气稳固。${occurrenceName(wealth)}仅有${occurrenceName(root)}一处同干余气根，无另外财根、合绊、邻位有根比劫克财或食伤另生此财。按本条判断印多而财透根轻。`,
        verifiedSubconditions: [
          { id: 'seal-many', requirement: '印令与另一支同干本气均稳固（项目充分条件）', status: 'present', evidence: roots },
          { id: 'wealth-root-light', requirement: '唯一透财，唯一同干余气根，无另一路生财（项目充分条件）', status: 'present',
            evidence: [occurrenceName(wealth), occurrenceName(root)] },
        ],
      };
    },
  },
  {
    id: 'cheng-shi-sheng-cai',
    kind: '成',
    patterns: ['食神格'],
    text: '食神生财，食格成也。',
    test: ctx => {
      const clear = clearOutputWealth(ctx, '食神');
      if (clear) return clear;
      const food = [
        ...ctx.visibleByGod('食神').map(item => ({ ...item, layer: '透干' })),
        ...ctx.hiddenByGod('食神').map(item => ({ ...item, layer: '藏干' })),
      ];
      const wealth = [
        ...ctx.visibleByGod('正财', '偏财').map(item => ({ ...item, layer: '透干' })),
        ...ctx.hiddenByGod('正财', '偏财').map(item => ({ ...item, layer: '藏干' })),
      ];
      if (!food.length || !wealth.length) return null;
      const generationPairs = food.flatMap(source => wealth.map(target =>
        stemGeneratesStem(source, target) ? { source, target } : null).filter(Boolean));
      if (!generationPairs.length) return {
        candidate: true,
        detail: `盘面列出食神与财星，但十神资料未能核出食神生财的五行方向；食神：${food.map(item => `${item.layer}${item.position}${item.stem}`).join('、')}；财星：${wealth.map(item => `${item.layer}${item.position}${item.stem}${item.tenGod}`).join('、')}。`,
        reason: '关系方向与十神标注不一致，保留候选，不能按名称共现判成。',
      };
      const exposedPairs = generationPairs.filter(({ source, target }) =>
        source.layer === '透干' || target.layer === '透干');
      if (!exposedPairs.length) return {
        candidate: true,
        detail: `仅在藏干核到食神生财方向：${generationPairs.map(({ source, target }) => `${source.position}${source.stem}生${target.position}${target.stem}`).join('；')}；承接格局主线的作用尚未核实。`,
        reason: '两端均伏藏时只能确认五行生向，不能直接断定食神生财已构成可用主线。',
      };
      return {
        candidate: true,
        detail: `食神生财五行方向可见：${exposedPairs.map(({ source, target }) => `${source.layer}${source.position}${source.stem}食神生${target.layer}${target.position}${target.stem}${target.tenGod}`).join('；')}。至少一端透干；尚未证明这颗食神与财星构成本格可用主线。`,
        reason: '透干生向是必要的盘面证据，不等于食神确实生助财星并构成完整格局；未核格神、财星有力与其他破救作用，故不计成格命中。',
        verifiedSubconditions: [
          { id: 'food-wealth-direction', requirement: '食神生财五行方向且至少一端透干', status: 'present',
            evidence: exposedPairs.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'food-wealth-mainline', requirement: '食神实际生财并承接月令格局主线', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'cheng-shi-dai-sha-wu-cai',
    kind: '成',
    patterns: ['食神格'],
    text: '或食带煞而无财，弃食就煞而透印，食格成也。',
    test: ctx => {
      const hasFood = ctx.has('食神');
      const hasSha = ctx.has('七杀');
      const hasWealth = ctx.has('正财', '偏财');
      const hasExposedSeal = ctx.sees('正印', '偏印');
      const routes = [];
      // 第10篇把两路并列列举，不能把“无财”错误地当成弃食就杀透印的共同前提。
      if (hasFood && hasSha && !hasWealth) routes.push({
        verifiedCondition: true,
        absenceRequirements: ['正财', '偏财'],
        verifiedSubconditions: [
          { id: 'food-present', requirement: '食神格见食神', status: 'present',
            evidence: occurrencesByGod(ctx, '食神').map(occurrenceName) },
          { id: 'kill-present', requirement: '食带煞', status: 'present',
            evidence: occurrencesByGod(ctx, '七杀').map(occurrenceName) },
          { id: 'no-wealth', requirement: '全盘无正偏财', status: 'present', evidence: [] },
        ],
        text: '或食带煞而无财，食格成也。',
        detail: '第10篇明列成格条件：食神格中见食神、七杀且全盘无正偏财；本条只确认该条文条件命中，不推断七杀实际受制、主线强弱或与其他成败条并见后的总结果。',
        source: CLASSIC_SOURCE('论用神', 10),
      });
      if (hasFood && hasSha && hasExposedSeal) routes.push({
        candidate: true,
        verifiedSubconditions: [
          { id: 'food-and-kill-present', requirement: '食神与七杀同见', status: 'present',
            evidence: [...occurrencesByGod(ctx, '食神'), ...occurrencesByGod(ctx, '七杀')].map(occurrenceName) },
          { id: 'seal-exposed', requirement: '印透干', status: 'present',
            evidence: ctx.visibleByGod('正印', '偏印').map(occurrenceName) },
          { id: 'food-abandoned-kill-used', requirement: '弃食就煞并以印相辅实际成立', status: 'undetermined' },
        ],
        text: '弃食就煞而透印，食格成也。',
        detail: `第10篇路线候选：弃食就煞而透印${hasWealth ? '；另见财星，是否实际弃财就煞印未核' : ''}。`,
        reason: '“弃食就煞”涉及取用主从，当前仅核食神、七杀与透印事实；未判食神是否实际弃用、七杀是否为用及主从去留。',
        source: CLASSIC_SOURCE('论用神', 10),
      });
      // 第38篇补出不同路线：无印、单露偏官、无财。必须保留它自己的篇章出处。
      const visibleSha = ctx.visibleByGod('七杀');
      if (hasFood && visibleSha.length === 1 && !ctx.has('正印', '偏印') && !hasWealth) routes.push({
        candidate: true,
        absenceRequirements: ['正印', '偏印', '正财', '偏财'],
        verifiedSubconditions: [
          { id: 'one-exposed-kill', requirement: '单露一位偏官', status: 'present',
            evidence: visibleSha.map(occurrenceName) },
          { id: 'no-seal-and-wealth', requirement: '全盘无印无财', status: 'present', evidence: [] },
          { id: 'single-kill-route-effective', requirement: '单露偏官专例实际成局', status: 'undetermined' },
        ],
        text: '若无印绶而单露偏官，只要无财，亦为贵格。',
        detail: '第38篇专例候选：无印绶、仅一位七杀透出、全局无财；原文专例与全局取用仍待核。',
        reason: '已按专篇字面分别检查无印、七杀唯一透出及无财；“单露”是否还限制其他透干、原文路线在全局中的适用边界及专例可推广范围未核，故只列候选。',
        source: CLASSIC_SOURCE('论食神', 38),
      });
      return routes.length > 0 ? routes : null;
    },
  },
  {
    id: 'cheng-jin-shui-shi-yong-sha',
    kind: '成',
    patterns: ['食神格'],
    source: CLASSIC_SOURCE('论食神', 38),
    text: '若金水食神而用煞，贵而且秀。',
    candidateReason: '原文限定“用煞”，不是见七杀即成；舒尚书例只能提供篇内例证，当前程序没有判定七杀是否为用及本条可推广范围的可靠依据。',
    test: ctx => {
      if (ctx.facts.dayElement !== '金' || !ctx.has('食神') || !ctx.has('七杀')) return null;
      const waterFood = occurrencesByGod(ctx, '食神')
        .filter(item => STEM_ELEMENT[item.stem] === '水');
      if (!waterFood.length) return null;
      const kills = occurrencesByGod(ctx, '七杀');
      return {
        candidate: true,
        detail: `金日主见水食神（${waterFood.map(occurrenceName).join('、')}）与七杀（${kills.map(occurrenceName).join('、')}）；${['亥', '子', '丑'].includes(ctx.monthBranch) ? '月令在冬支' : '月令不在舒尚书冬令例式'}。是否确以七杀为用及本条推广边界仍待核。`,
        verifiedSubconditions: [
          { id: 'metal-day', requirement: '金日主', status: 'present', evidence: [ctx.facts.dayStem] },
          { id: 'water-food-present', requirement: '水食神入局', status: 'present',
            evidence: waterFood.map(occurrenceName) },
          { id: 'kill-present', requirement: '七杀入局', status: 'present', evidence: kills.map(occurrenceName) },
          { id: 'kill-actually-used', requirement: '确以七杀为用', status: 'undetermined' },
          { id: 'example-season-scope', requirement: '舒尚书冬令例式是否可推广', status: 'undetermined',
            exampleMonthBranch: '子', currentMonthBranch: ctx.monthBranch },
        ],
        resolvableBy: ['确认本条在食神格中的适用范围', '确认七杀确为本局所用而非仅透出'],
      };
    },
  },
  {
    id: 'cheng-shi-cai-xian-sha-hou',
    kind: '成',
    patterns: ['食神格'],
    source: CLASSIC_SOURCE('论食神', 38),
    text: '至若食神透煞。本忌见财，而财先煞后，食以间之，而财不能党煞，亦可就贵。',
    test: ctx => {
      const wealth = ctx.positionsOf('正财', '偏财');
      const food = ctx.positionsOf('食神');
      const sha = ctx.positionsOf('七杀');
      if (wealth.length === 0 || food.length === 0 || sha.length === 0) return null;
      if (wealth.length !== 1 || food.length !== 1 || sha.length !== 1) {
        return {
          candidate: true,
          verifiedSubconditions: [
            { id: 'wealth-food-kill-exposed', requirement: '财食杀均透', status: 'present',
              counts: { wealth: wealth.length, food: food.length, kill: sha.length } },
            { id: 'unique-sequence', requirement: '财先食间杀后的唯一干头次序', status: 'undetermined' },
            { id: 'wealth-not-supporting-kill', requirement: '财不能党煞', status: 'undetermined' },
          ],
          detail: '财、食神、七杀虽透出，但至少一类有重复干头，单一先后次序无法直接套用刘提台例。',
          reason: '需逐干核对重复透干的作用对象与财是否党杀；本文例证不足以裁定复见时的通用次序。',
        };
      }
      return wealth[0] < food[0] && food[0] < sha[0]
        ? {
          candidate: true,
          verifiedSubconditions: [
            { id: 'wealth-food-kill-order', requirement: '财在前、食神居中、七杀在后',
              status: 'present', positions: { wealth: wealth[0], food: food[0], kill: sha[0] } },
            { id: 'food-actually-separates-kill', requirement: '食以间之并实际制煞', status: 'undetermined' },
            { id: 'wealth-not-supporting-kill', requirement: '财不能党煞', status: 'undetermined' },
          ],
          detail: '财在前、食神居中、七杀在后，符合刘提台例所举干头次序。',
          reason: '本条目前核了财、食、杀各一位及干头次序；原文还要求“财不能党煞”，并以食神间隔、制煞作用实现为前提，程序尚未核定财是否助杀及食神是否实际制杀，故只列候选。',
          source: CLASSIC_SOURCE('论食神', 38),
        }
        : {
          rejected: true,
          detail: `财、食神、七杀各透一位，但干头次序为财${wealth[0]}、食${food[0]}、杀${sha[0]}，不符合本条“财先、食间、煞后”的次序。`,
          verifiedSubconditions: [
            { id: 'wealth-food-kill-exposed', requirement: '财食杀均透且各一位', status: 'present',
              positions: { wealth: wealth[0], food: food[0], kill: sha[0] } },
            { id: 'wealth-food-kill-order', requirement: '财在前、食神居中、七杀在后', status: 'absent',
              positions: { wealth: wealth[0], food: food[0], kill: sha[0] } },
          ],
        };
    },
  },
  {
    id: 'cheng-sha-zhi',
    kind: '成',
    patterns: ['七杀格'],
    text: '身强七煞逢制，煞格成也。',
    test: ctx => {
      if (!ctx.has('七杀') || !ctx.has('食神', '伤官')) return null;
      // 原文把“身强”列为必要条件；程序若已判身弱，此路线不能命中。
      const directPairs = ctx.visibleControlPairs(['食神', '伤官'], ['七杀']);
      const directControl = directPairs.length > 0;
      if (hiddenFactsIntegrity(ctx.facts).complete && !ctx.sees('正财', '偏财', '正印', '偏印', '正官')) {
        const body = bodySupportForPattern(ctx);
        const monthKill = ctx.facts.monthHidden?.[0];
        const visibleOutput = ctx.visibleByGod('食神', '伤官');
        const visibleKill = ctx.visibleByGod('七杀');
        const foodOverRooted = visibleOutput[0]?.tenGod === '食神' && Object.values(ctx.facts.hidden)
          .filter(rows => rows.some(row => row.stem === visibleOutput[0].stem)).length >= 3
          && stableRootKeys(ctx, monthKill?.stem, true).length <= 1;
        if (body.supported && monthKill?.tenGod === '七杀' && visibleOutput.length === 1
          && !foodOverRooted
          && visibleKill.every(item => item.stem === monthKill.stem && exposedUnbound(ctx, item))
          && stableRootKeys(ctx, monthKill.stem).includes('month') && exposedUnbound(ctx, visibleOutput[0])
          && stableRootKeys(ctx, visibleOutput[0].stem, true).length > 0
          && controlDirectionPairs(visibleOutput, [monthKill]).length > 0) return {
          verifiedCondition: true, evidenceScope: 'project_kill_control_rooted',
          detail: `月令七杀${monthKill.stem}根气稳定，由独透且通根的${occurrenceName(visibleOutput[0])}制约；日主有稳定根及独立扶身支。按项目结构确认身能任杀与制神可用。`,
          verifiedSubconditions: [
            { id: 'kill-effectively-controlled', requirement: '透食伤制月令杀的充分结构', status: 'present', evidence: [occurrenceName(visibleOutput[0]), monthKill.stem] },
            { id: 'body-strong', requirement: '日主承载的项目充分条件', status: 'present', evidence: [...body.ownRoots, ...body.sealRoots].map(key => POSITION_COLUMNS[key]) },
          ],
        };
      }
      // 第40篇第4段还列出“财先食后”与“印先食后”两种特殊位置次序。
      // 这里只登记四柱柱序事实；不据此推断财已党杀、印已损食或制化成功。
      const foodPositions = ctx.positionsOf('食神');
      const wealthPositions = ctx.positionsOf('正财', '偏财');
      const sealPositions = ctx.positionsOf('正印', '偏印');
      const ordered = (left, right) => left.some(a => right.some(b => a < b));
      const orderNotes = [];
      if (ordered(wealthPositions, foodPositions)) orderNotes.push('透干柱序见财先食后（第40篇第4段结构候选）');
      if (ordered(sealPositions, foodPositions)) orderNotes.push('透干柱序见印先食后（第40篇第4段结构候选）');
      const beforeFood = ctx.visibleByGod('正财', '偏财');
      const foods = ctx.visibleByGod('食神');
      const kills = ctx.visibleByGod('七杀');
      const monthKill = ctx.facts.monthHidden?.[0];
      const seals = ctx.visibleByGod('正印', '偏印');
      if (foods.length === 1 && kills.length === 1 && hiddenFactsIntegrity(ctx.facts).complete) {
        const [food] = foods;
        const [kill] = kills;
        const foodRoots = Object.entries(ctx.facts.hidden).filter(([, rows]) => rows.some(row => row.stem === food.stem));
        const killRoots = stableRootKeys(ctx, kill.stem, true);
        const sameKill = directPairs.some(({ from, to }) => from.key === food.key && to.key === kill.key);
        const supportedSeal = seals.length === 1 && ordered(sealPositions, foodPositions)
          && exposedUnbound(ctx, seals[0]) && stableRootKeys(ctx, seals[0].stem, true).length > 0
          && ctx.visibleControlPairs(['正印', '偏印'], ['食神']).some(({ from, to }) => from.key === seals[0].key && to.key === food.key);
        if (sameKill && supportedSeal && foodRoots.length >= 3 && killRoots.length > 0
          && ctx.facts.monthHidden.some(row => row.stem === kill.stem) && exposedUnbound(ctx, food)
          && exposedUnbound(ctx, kill) && !ctx.sees('正官', '正财', '偏财')) return {
          verifiedCondition: true, evidenceScope: 'project_seal_checks_excess_food', source: CLASSIC_SOURCE('论偏官', 40),
          detail: `${occurrenceName(food)}同干根见${foodRoots.length}支，先透且有稳定根的${occurrenceName(seals[0])}制约这一食神。食仍制同一月令杀，按项目根气条件接入“印先食后，食太旺而印制”分支。`,
          verifiedSubconditions: [{ id: 'seal-controls-excess-food', requirement: '多支同根之食由先透印制约', status: 'present',
            evidence: [occurrenceName(seals[0]), occurrenceName(food), occurrenceName(kill)] }],
        };
        if (sameKill && foodRoots.length >= 3 && killRoots.length === 1 && seals.length === 0
          && beforeFood.length === 0 && exposedUnbound(ctx, food) && exposedUnbound(ctx, kill)) return {
          rejected: true,
          detail: '食神至少三支同干有根，七杀仅一处稳定同类根，且无透财或透印调节。该项目分支提示可能制伏过度，本条不能按制伏得宜计成。',
          verifiedSubconditions: [{ id: 'kill-control-excess-risk', requirement: '制伏得宜', status: 'undetermined',
            evidence: [...foodRoots.map(([key]) => `食根${POSITION_COLUMNS[key]}`), `杀根${POSITION_COLUMNS[killRoots[0]]}`] }],
        };
      }
      if (!ctx.sees('正官', '正印', '偏印') && beforeFood.length === 1 && foods.length === 1
        && kills.length === 1 && ordered(wealthPositions, foodPositions) && monthKill?.stem === kills[0].stem
        && hiddenFactsIntegrity(ctx.facts).complete && stableRootKeys(ctx, kills[0].stem).includes('month')
        && bodySupportForPattern(ctx).supported && [beforeFood[0], foods[0], kills[0]].every(star => exposedUnbound(ctx, star)
          && stableRootKeys(ctx, star.stem, true).length > 0)
        && stemGeneratesStem(beforeFood[0], kills[0])
        && directPairs.some(({ from, to }) => from.key === foods[0].key && to.key === kills[0].key)) return {
        verifiedCondition: true, evidenceScope: 'project_wealth_precedes_food_controls_kill',
        ruledOutFailureIds: ['bai-sha-cai-wu-zhi'],
        source: CLASSIC_SOURCE('论偏官', 40),
        detail: `${occurrenceName(beforeFood[0])}在食神之前，财生月令同干之杀，后透的${occurrenceName(foods[0])}制同一颗杀。三者各有稳定根，日主根与生扶齐备，按第40篇财先食后分路确认。`,
        verifiedSubconditions: [{ id: 'wealth-before-food-control', requirement: '财先食后，后食制同一七杀', status: 'present',
          evidence: [occurrenceName(beforeFood[0]), occurrenceName(foods[0]), occurrenceName(kills[0])] }],
      };
      return {
        candidate: true,
        detail: `七杀格有食伤事实（食伤${ctx.sees('食神', '伤官') ? '透' : '仅藏'}）；${directControl ? '透干间已有食伤克七杀的关系事实' : '尚未见透干食伤克七杀的关系事实'}；${orderNotes.length ? `${orderNotes.join('；')}；` : '当前透干柱序未显示第40篇所举财先食后或印先食后；'}日主${ctx.strength?.status === 'strong' ? '被旺衰模块标记身强' : '强弱未确认'}；制伏是否有效未核。`,
        verifiedSubconditions: [
          { id: 'kill-present', requirement: '七杀入局', status: 'present',
            evidence: occurrencesByGod(ctx, '七杀').map(occurrenceName) },
          { id: 'food-or-hurt-present', requirement: '食伤入局', status: 'present',
            evidence: occurrencesByGod(ctx, '食神', '伤官').map(occurrenceName) },
          { id: 'visible-control-direction', requirement: '透食伤克透杀方向',
            status: directControl ? 'present' : 'undetermined',
            evidence: directPairs.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'body-strong', requirement: '身强', status: 'undetermined',
            strengthStatus: ctx.strength?.status ?? 'missing', ruleNature: 'classical_qualitative_term',
            evidence: hiddenFactsIntegrity(ctx.facts).complete
              ? stableRootKeys(ctx, ctx.facts.dayStem, true).map(key => POSITION_COLUMNS[key]) : [] },
          { id: 'kill-effectively-controlled', requirement: '七杀实际制伏得宜', status: 'undetermined' },
        ],
        reason: '原文要求“身强”且“七煞逢制”；第40篇第4段另列财先食后、印先食后的特殊次序，柱序相合只作检索线索，不证明生杀、实际制杀作用或印制过食成立。明确身弱时不属身强逢制一路；旺衰程序标签仍未按本篇例证校准，故只列候选。',
      };
    },
  },
  {
    id: 'cheng-sha-yin',
    kind: '成',
    patterns: ['七杀格'],
    ruleNature: 'program_heuristic',
    source: CLASSIC_SOURCE('论偏官', 40),
    text: '有七煞用印者，印能护煞；印有情，便为贵格。',
    candidateReason: '第40篇另列“杀重身轻、食制不能任而转就印”的路线；财透与否是需要评估的竞争/作用事实，原文未将“全局不透财”规定为七杀用印候选的共同入口条件。当前没有核定杀为用、印护杀或“有情”。',
    test: ctx => {
      if (!ctx.has('七杀') || !ctx.has('正印', '偏印')) return null;
      const detailSuffix = ctx.sees('正财', '偏财')
        ? '另见透财，须核其是否损印、是否党杀及与食制路线的关系；不据此删去用印候选。'
        : '当前未见财透；这本身不能证明印已护杀或有情。';
      const monthHiddenIntegrity = hiddenFactsIntegrity(ctx.facts);
      const monthHiddenKill = ctx.hiddenByGod('七杀').filter(item => item.key === 'month');
      const monthHiddenSeal = ctx.hiddenByGod('正印', '偏印').filter(item => item.key === 'month');
      const sameMonthEvidence = monthHiddenIntegrity.complete && monthHiddenKill.length && monthHiddenSeal.length
        ? [{
          id: 'sha-seal-share-month-command',
          status: 'source_example_structure',
          evidence: `月支${ctx.monthBranch}同藏七杀${monthHiddenKill.map(item => item.stem).join('、')}与印${monthHiddenSeal.map(item => item.stem).join('、')}`,
          sourceQuote: '戊与辛同通月令，是煞印有情也。',
          scope: '仅确认与第40篇命例相似的同通月令结构；不单独证明七杀为用、印已护杀或本条格成。',
        }]
        : [];
      const sharedMonthBranch = !monthHiddenIntegrity.complete
        ? `月支${ctx.monthBranch}藏干资料不完整（${monthHiddenIntegrity.reason}），无法核对杀印是否同藏月支。`
        : monthHiddenKill.length && monthHiddenSeal.length
        ? `月支${ctx.monthBranch}同藏七杀${monthHiddenKill.map(item => item.stem).join('、')}与印${monthHiddenSeal.map(item => item.stem).join('、')}，与第40篇命例“戊与辛同通月令”有结构相似处；这只是可核事实，不单独证明印有情。`
        : `月支${ctx.monthBranch}未同时藏见七杀与印的事实；仍须核两者是否各自通月令及原文“有情”的具体作用，不能仅按透干共见判定。`;
      const routes = [{
        candidate: true,
        text: '有七煞用印者，印能护煞，本非所宜，而印有情，便为贵格。',
        detail: `印有情路线核查入口：盘中有七杀与印（${ctx.sees('正印', '偏印') ? '印透' : '印藏'}）事实；${sharedMonthBranch}尚未确认印是否实际护杀或另有有情依据。${detailSuffix}`,
        verifiedSubconditions: sameMonthEvidence,
        reason: '本条要求“用印”“印能护煞”且“印有情”；七杀与印共见只提供检查入口，不等于作用链成立。',
        resolvableBy: ['确认七杀是否为用', '对照月支藏干及杀印各自通根，核“同通月令”是否成立', '核印是否实际护杀及财食的竞争作用'],
      }];
      if (ctx.has('食神', '伤官')) {
        routes.push({
          candidate: true,
          text: '亦有煞重身轻，用食则身不能当，不若转而就印。',
          detail: `转印路线核查入口：盘中兼见七杀、食伤与印；旺衰程序标记日主${ctx.strength?.status === 'weak' ? '偏弱' : ctx.strength?.status === 'strong' ? '偏强' : '强弱未定'}，但“煞重”“身轻”“食制不能任”及是否转而用印均未按本篇例证核定。${detailSuffix}`,
          reason: '不能因食伤与印并见就断“食制不能任、转而就印”；需分别核杀身轻重、食制能力及印的实际承接作用。',
          resolvableBy: ['核煞重身轻', '核食制是否不能任', '核是否转而就印及印是否能承接'],
        });
      } else {
        routes.push({
          candidate: true,
          text: '有煞无食制而用印当者。',
          detail: `无食伤事实的印当路线核查入口：盘中有七杀与印，未见食神或伤官；“无食制”是否正是本篇所指情形、印是否当用及能否护杀仍待核。${detailSuffix}`,
          reason: '未见食伤不等于已经证明“无食制而用印当”；仍须确认七杀为用、印能任杀，以及此例式能否推广。',
          resolvableBy: ['核“无食制”的篇内适用条件', '确认七杀是否为用、印是否当用', '核印护杀及全局去留'],
        });
      }
      return routes;
    },
  },
  {
    id: 'ZQ40-13',
    kind: '成',
    patterns: ['七杀格'],
    source: CLASSIC_SOURCE('论偏官', 40),
    text: '更有杂气七煞，干头不透财以清用，亦可取贵。',
    candidateReason: '本条只提供杂气七杀不透财的取清线索；财不透不能单独证明七杀为用、格已取清或达到贵格，须与杂气本格及其他作用路线合看。',
    test: ctx => {
      if (!String(ctx.pattern?.name ?? '').includes('杂气') || !ctx.has('七杀')) return null;
      if (ctx.sees('正财', '偏财')) return null;
      const hiddenWealth = ctx.has('正财', '偏财');
      return {
        candidate: true,
        absenceRequirements: ['正财', '偏财'],
        absenceScope: 'exposed',
        verifiedSubconditions: [
          { id: 'mixed-qi-kill-pattern', requirement: '杂气七杀本格', status: 'present',
            evidence: [ctx.pattern?.name] },
          { id: 'kill-present', requirement: '七杀入局', status: 'present',
            evidence: occurrencesByGod(ctx, '七杀').map(occurrenceName) },
          { id: 'wealth-not-exposed', requirement: '干头不透财', status: 'present',
            evidence: hiddenWealth ? occurrencesByGod(ctx, '正财', '偏财').map(occurrenceName) : [] },
          { id: 'kill-used-and-cleared', requirement: '七杀确为所用且取清', status: 'undetermined' },
        ],
        detail: `本格为杂气七杀；四柱未见正、偏财透干${hiddenWealth ? '（财仅藏支）' : ''}，与第40篇第13段“干头不透财以清用”入口相合；七杀是否确为所用及是否取清未判。`,
        reason: '“不透财”是此条的必要入口事实之一，不等于财星全无，也不单独证明格成或高低；仍须核对杂气七杀的取用、全局去留与其他专篇路径。',
        resolvableBy: ['确认本格确属杂气七杀', '核查全局是否有财透', '核七杀是否为用及取清是否成立'],
      };
    },
  },
  {
    id: 'cheng-sha-cai',
    kind: '成',
    patterns: ['七杀格'],
    source: CLASSIC_SOURCE('论偏官', 40),
    text: '有煞而用财者，财以党煞，本非所喜；或食被制不能伏煞，财去印存食而生不足之煞；又有身重煞轻、煞化印、用神不清而借财清格。',
    candidateReason: '本篇明确保留“杀用财”的特殊路线，但列出的必要作用链尚未被程序判定；不得把财生杀、财杀并见直接写成成格。',
    test: ctx => {
      if (!ctx.has('七杀') || !ctx.has('正财', '偏财') || !ctx.has('正印', '偏印')) return null;
      const wealth = occurrencesByGod(ctx, '正财', '偏财');
      const killings = occurrencesByGod(ctx, '七杀');
      const wealthToKill = generationPairs(wealth, killings);
      const results = [];
      if (ctx.has('食神')) results.push({
        candidate: true,
        text: '或食被制不能伏煞，而财以去印存食，便为贵格。',
        detail: `盘中具备七杀、财、印、食神事实（${ctx.sees('七杀') ? '杀透' : '杀藏'}、${ctx.sees('正财', '偏财') ? '财透' : '财藏'}）；${wealthToKill.length ? `财生杀五行方向：${wealthToKill.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`).join('；')}` : '未核出财生杀的五行方向'}；尚未核食神是否被制且不能伏杀、财是否去印存食及杀食能否两得其用。`,
        verifiedSubconditions: [
          { id: 'wealth-generates-killing', requirement: '财生不足之煞', status: wealthToKill.length ? 'present' : 'undetermined', evidence: wealthToKill.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'food-restrained', requirement: '食被制不能伏煞', status: 'undetermined' },
          { id: 'wealth-removes-seal-preserves-food', requirement: '财去印存食', status: 'undetermined' },
        ],
        reason: '有星神共现不等于第40篇第9—10段的完整“食被制—清食存食—生不足杀—仍以食制杀”作用链。',
        resolvableBy: ['核食神是否被制、不能伏杀', '核财是否去印存食并生不足之杀', '核制杀作用是否仍有效'],
      });
      results.push({
        candidate: true,
        text: '又有身重煞轻，煞又化印，用神不清，而借财以清格，亦为贵格。',
        detail: `盘中具备七杀、财、印事实（${ctx.sees('七杀') ? '杀透' : '杀藏'}、${ctx.sees('正财', '偏财') ? '财透' : '财藏'}）；尚未核身重杀轻、杀化印、用神不清及财是否实际清格。`,
        verifiedSubconditions: [
          { id: 'body-heavy-killing-light', requirement: '身重煞轻', status: 'undetermined' },
          { id: 'killing-transforms-into-seal', requirement: '煞化印', status: 'undetermined' },
          { id: 'unclear-use-cleared-by-wealth', requirement: '用神不清而借财清格', status: 'undetermined' },
        ],
        reason: '本候选对应第40篇第11—12段，不与“食被制、财去印存食”路线合并；仅见财印杀不足以判该路径成立。',
        resolvableBy: ['核身重杀轻与杀化印事实', '核用神是否不清', '核借财清格的作用链'],
      });
      return results;
    },
  },
  {
    id: 'cheng-shang-sheng-cai',
    kind: '成',
    patterns: ['伤官格'],
    text: '伤官生财，伤官格成也。',
    test: ctx => {
      const clear = clearOutputWealth(ctx, '伤官');
      if (clear) return clear;
      const hurts = [
        ...ctx.visibleByGod('伤官').map(item => ({ ...item, layer: '透干' })),
        ...ctx.hiddenByGod('伤官').map(item => ({ ...item, layer: '藏干' })),
      ];
      const wealth = [
        ...ctx.visibleByGod('正财', '偏财').map(item => ({ ...item, layer: '透干' })),
        ...ctx.hiddenByGod('正财', '偏财').map(item => ({ ...item, layer: '藏干' })),
      ];
      if (!hurts.length || !wealth.length) return null;
      const generationPairs = hurts.flatMap(hurt => wealth.map(money =>
        stemGeneratesStem(hurt, money) ? { hurt, money } : null).filter(Boolean));
      const exposedPairs = generationPairs.filter(({ hurt, money }) =>
        hurt.layer === '透干' || money.layer === '透干');
      if (exposedPairs.length > 0) return {
        candidate: true,
        detail: `伤官生财五行方向可见：${exposedPairs.map(({ hurt, money }) => `${hurt.layer}${hurt.position}${hurt.stem}伤官生${money.layer}${money.position}${money.stem}${money.tenGod}`).join('；')}。至少一端透干；尚未证明这颗伤官与财星构成本格可用主线。`,
        reason: '透干生向是必要的盘面证据，不等于伤官确实生助财星并构成完整格局；未核格神、财星有力与其他破救作用，故不计成格命中。',
        verifiedSubconditions: [
          { id: 'hurt-wealth-direction', requirement: '伤官生财五行方向且至少一端透干', status: 'present',
            evidence: exposedPairs.map(({ hurt, money }) => `${occurrenceName(hurt)}生${occurrenceName(money)}`) },
          { id: 'hurt-wealth-mainline', requirement: '伤官实际生财并承接月令格局主线', status: 'undetermined' },
        ],
      };
      if (generationPairs.length > 0) return {
        candidate: true,
        detail: `仅在藏干核到伤官生财方向：${generationPairs.map(({ hurt, money }) => `${hurt.position}${hurt.stem}生${money.position}${money.stem}`).join('；')}；承接格局主线的作用尚未核实。`,
        reason: '两端均伏藏时只能确认五行生向，不能直接断定伤官生财已构成可用主线。',
      };
      return {
        candidate: true,
        detail: `盘中见伤官与财星，但按天干五行未核出实际生向；伤官：${hurts.map(item => `${item.layer}${item.position}${item.stem}`).join('、')}；财星：${wealth.map(item => `${item.layer}${item.position}${item.stem}${item.tenGod}`).join('、')}。`,
        reason: '原文要求“伤官生财”。只有核出伤官五行生财星五行的关系，才命中本条；名称并见不代替生向。',
        openQuestions: ['多个伤官/财星并见时各自的生向关系', '透干与藏干同时出现时关系主次及全局格局成败'],
      };
    },
  },
  {
    id: 'cheng-shang-pei-yin',
    kind: '成',
    patterns: ['伤官格'],
    ruleNature: 'program_heuristic',
    text: '或伤官佩印而伤官旺，印有根，伤官格成也。',
    test: ctx => {
      const seals = ctx.visibleByGod('正印', '偏印');
      if (!ctx.has('伤官') || seals.length === 0) return null;
      const rooted = seals.map(item => ({ item, root: sameElementRootEvidence(ctx.facts, item.stem) }));
      const rootedSeals = rooted.filter(item => item.root?.status === 'present');
      if (rootedSeals.length === 0 && rooted.every(item => item.root?.status === 'absent')) return null;
      return {
        candidate: true,
        detail: `见伤官与透印；透印${rootedSeals.length
          ? rootedSeals.map(({ item, root }) => `（${item.stem}${item.tenGod}在${root.roots.map(entry => `${entry.pillar}藏${entry.stem}`).join('、')}见${root.roots.some(entry => entry.match === 'same_stem') ? '同干' : '同五行'}根）`).join('；')
          : '根气资料不全'}；伤官程序权重${ctx.weightOf('伤官').toFixed(2)}（权重1.00门槛不作古法否决）。`,
        reason: '本条原文要求伤官旺、印有根并能佩印制伤；现有程序权重没有古籍阈值依据，不能用权重低于1.00直接排除此路线。根气按所选藏干表初筛，伤官旺度与佩印作用链仍待核，只列候选。',
        verifiedSubconditions: rooted.map(({ item, root }) => ({
          id: 'seal-root-observed',
          requirement: '印有根',
          status: root?.status ?? 'unknown',
          sealStem: item.stem,
          sealTenGod: item.tenGod,
          roots: root?.roots ?? [],
          evidenceScope: 'selected_hidden_stem_table_same_element_observation',
          limitation: '仅记录所选藏干表中同五行藏气；不等于印能有效佩印制伤，也不替代伤官旺的古法判据。',
        })),
      };
    },
  },
  {
    id: 'ZQ42-15',
    kind: '成',
    patterns: ['伤官格'],
    source: {
      ...CLASSIC_SOURCE('论伤官', 42),
      locator: '第15—16段',
      textLayer: '电子录文，正文与注文层级待核',
    },
    text: '有伤官用官者，他格不用，金水独宜，然要财印为辅，不可伤官并透。',
    test: ctx => {
      if (ctx.facts.dayElement !== '金' || !['亥', '子', '丑'].includes(ctx.monthBranch)
        || !ctx.has('伤官') || !ctx.sees('正官')) return null;
      const wealth = ctx.visibleByGod('正财', '偏财');
      const seals = ctx.visibleByGod('正印', '偏印');
      const exposedHurting = ctx.visibleByGod('伤官');
      const checks = [
        { id: 'winter-metal', requirement: '金日主生于冬令', status: 'present',
          evidence: `日主${ctx.facts.dayStem}，月支${ctx.monthBranch}` },
        { id: 'officer-exposed', requirement: '正官透干', status: 'present',
          evidence: ctx.visibleByGod('正官').map(item => `${item.position}${item.stem}`) },
        { id: 'wealth-aids', requirement: '财为辅', status: wealth.length ? 'present' : 'undetermined',
          evidence: wealth.map(item => `${item.position}${item.stem}${item.tenGod}`),
          limitation: wealth.length ? '财透只证明财星可见，是否实际辅官仍须核作用。' : '未见财透；藏财是否可为辅须核透藏及位置。' },
        { id: 'seal-aids', requirement: '印为辅', status: seals.length ? 'present' : 'undetermined',
          evidence: seals.map(item => `${item.position}${item.stem}${item.tenGod}`),
          limitation: seals.length ? '印透只证明印星可见，是否实际护官仍须核作用。' : '未见印透；藏印是否可为辅须核透藏及位置。' },
        { id: 'hurting-not-exposed', requirement: '伤官不并透',
          status: exposedHurting.length ? 'absent' : 'present',
          evidence: exposedHurting.map(item => `${item.position}${item.stem}伤官`) },
      ];
      const rejected = exposedHurting.length > 0;
      return {
        candidate: !rejected,
        rejected,
        detail: `金日主${ctx.facts.dayStem}生于${ctx.monthBranch}月，正官透出；财${wealth.length ? '透' : '未透'}、印${seals.length ? '透' : '未透'}、伤官${exposedHurting.length ? '并透' : '未透'}。第42篇金水伤官用官入口已核，财印是否实际辅官仍待判。`,
        verifiedSubconditions: checks,
        reason: rejected
          ? '第42篇明言“不可伤官并透”；此盘伤官已经透干，本条用官路线不成立。'
          : '第42篇把“金水独宜”“财印为辅”“不可伤官并透”并列限定。程序已逐项检查可见事实，但“为辅”的作用链及官根、轻重尚未完整核定；不把入口候选直接算作成格。',
        openQuestions: ['财是否实际生扶正官', '印是否实际护官而不夺伤', '官根与全局清浊是否满足专篇'],
      };
    },
  },
  {
    id: 'cheng-shang-sha-yin',
    kind: '成',
    patterns: ['伤官格'],
    text: '或伤官旺、身主弱而透煞印，伤官格成也。',
    ruleNature: 'program_heuristic',
    test: ctx => {
      if (!ctx.has('伤官') || !ctx.sees('七杀') || !ctx.sees('正印', '偏印')) return null;
      return {
        candidate: true,
        detail: `见伤官、透七杀与透印；旺衰模块标记日主${ctx.strength?.status === 'weak' ? '偏弱' : ctx.strength?.status === 'strong' ? '偏强（该程序标签未经本篇例证校准）' : '强弱未确认'}；伤官旺度未据古法定。`,
        verifiedSubconditions: [
          { id: 'hurting-present', requirement: '伤官入局', status: 'present',
            evidence: occurrencesByGod(ctx, '伤官').map(occurrenceName) },
          { id: 'kill-exposed', requirement: '七杀透干', status: 'present',
            evidence: ctx.visibleByGod('七杀').map(occurrenceName) },
          { id: 'seal-exposed', requirement: '印透干', status: 'present',
            evidence: ctx.visibleByGod('正印', '偏印').map(occurrenceName) },
          { id: 'hurting-prosperous', requirement: '伤官旺', status: 'undetermined',
            ruleNature: 'classical_qualitative_term' },
          { id: 'body-weak', requirement: '身主弱', status: 'undetermined',
            strengthStatus: ctx.strength?.status ?? 'missing', ruleNature: 'classical_qualitative_term' },
          { id: 'kill-seal-route-effective', requirement: '煞印作用承接伤官格', status: 'undetermined' },
        ],
        reason: '原文必要条件为伤官旺、身主弱且煞印透；当前旺衰标签尚未按本篇命例校准，不能用程序“身强”直接排除古籍候选。此处只保留待核路线，伤官旺度与煞印实际作用链仍未核。',
      };
    },
  },
  {
    id: 'cheng-shang-dai-sha-wu-cai',
    kind: '成',
    patterns: ['伤官格'],
    text: '或伤官带煞而无财，伤官格成也。',
    test: ctx => {
      if (!ctx.has('七杀') || ctx.has('正财', '偏财')) return null;
      return {
        verifiedCondition: true,
        absenceRequirements: ['正财', '偏财'],
        verifiedSubconditions: [
          { id: 'hurting-pattern', requirement: '伤官本格', status: 'present' },
          { id: 'kill-present', requirement: '带煞', status: 'present',
            evidence: occurrencesByGod(ctx, '七杀').map(occurrenceName) },
          { id: 'no-wealth', requirement: '全盘无正偏财', status: 'present' },
        ],
        detail: `伤官格中见七杀，且按完整四柱透干与藏干事实均未见正偏财；命中《论用神成败救应》第10篇“伤官带煞而无财”这一明列成格条件。本条不据此推断七杀受制、主线无冲突或整盘最终成格。`,
        source: CLASSIC_SOURCE('论用神', 10),
      };
    },
  },
  {
    id: 'cheng-ren-guan-sha',
    kind: '成',
    patterns: ['阳刃格'],
    text: '阳刃透官煞而露财印，不见伤官，阳刃格成也。',
    test: ctx => {
      const exposedWealth = ctx.visibleByGod('正财', '偏财').map(item => item.tenGod);
      const exposedSeal = ctx.visibleByGod('正印', '偏印').map(item => item.tenGod);
      const exposedHurtOfficer = ctx.visibleByGod('伤官');
      const hiddenHurtOfficer = ctx.has('伤官') && !ctx.sees('伤官');
      const hurtOfficerDetail = exposedHurtOfficer.length
        ? `伤官透干（${exposedHurtOfficer.map(item => `${item.stem}${({ year: '年干', month: '月干', day: '日干', hour: '时干' })[item.key] ?? item.key}`).join('、')}），不满足“不见伤官”口径`
        : hiddenHurtOfficer ? '另有伤官藏支；“不见伤官”是否包括藏干未裁' : '全盘未见伤官';
      const openQuestions = [];
      if (hiddenHurtOfficer) {
        openQuestions.push('伤官仅藏支；原文“不见伤官”是否包括藏干，当前版本未裁定');
      }
      if (exposedWealth.length === 0 || exposedSeal.length === 0) {
        openQuestions.push('原文“露财印”是财、印皆露还是财印择一，当前版本未裁定');
      }
      const routes = [];
      if (ctx.sees('正官') && (exposedWealth.length > 0 || exposedSeal.length > 0)) routes.push({
        verifiedCondition: exposedWealth.length > 0 && exposedSeal.length > 0 && !ctx.has('伤官'),
        absenceRequirements: ctx.has('伤官') ? [] : ['伤官'],
        verifiedSubconditions: [
          { id: 'officer-exposed', requirement: '正官透干', status: 'present',
            evidence: ctx.visibleByGod('正官').map(occurrenceName) },
          { id: 'wealth-exposed', requirement: '财露干',
            status: exposedWealth.length ? 'present' : 'absent' },
          { id: 'seal-exposed', requirement: '印露干',
            status: exposedSeal.length ? 'present' : 'absent' },
          { id: 'no-hurting-officer', requirement: '不见伤官',
            status: exposedHurtOfficer.length ? 'absent' : hiddenHurtOfficer ? 'undetermined' : 'present' },
          { id: 'officer-controls-blade', requirement: '正官实际制刃', status: 'undetermined' },
        ],
        text: '阳刃用官，另见财或印透',
        ...(exposedWealth.length > 0 && exposedSeal.length > 0 && !ctx.has('伤官') ? {} : { candidate: true }),
        detail: `${exposedWealth.length > 0 && exposedSeal.length > 0 && !ctx.has('伤官') ? '官路明列条件命中' : '官路候选'}：正官透；财${exposedWealth.length ? `透（${[...new Set(exposedWealth)].join('、')}）` : '未透'}、印${exposedSeal.length ? `透（${[...new Set(exposedSeal)].join('、')}）` : '未透'}；${hurtOfficerDetail}。此条命中只确认结构，不证明财助官、印护官的作用强度或全局无其他破格条件。`,
        reason: '第10篇明列“透官煞而露财印，不见伤官”；第44篇称“财印相随”，本程序据此按财、印均须透且全盘无伤官作正官路的严格结构条件。官星是否为用、财印实际作用及与其他成败条的合并仍由全局判断。',
        ...((openQuestions.length || exposedWealth.length === 0 || exposedSeal.length === 0)
          ? { openQuestions: [
            ...openQuestions,
            ...(exposedWealth.length === 0 || exposedSeal.length === 0
              ? ['“露财印”本轮按财印皆透的严格读法；其他版本或门派是否作财印择一，仍需单独登记'] : []),
          ] }
          : {}),
      });
      if (ctx.sees('七杀') && (exposedWealth.length > 0 || exposedSeal.length > 0)) routes.push({
        candidate: true,
        verifiedSubconditions: [
          { id: 'kill-exposed', requirement: '七杀透干', status: 'present',
            evidence: ctx.visibleByGod('七杀').map(occurrenceName) },
          { id: 'wealth-exposed', requirement: '财露干',
            status: exposedWealth.length ? 'present' : 'absent' },
          { id: 'seal-exposed', requirement: '印露干',
            status: exposedSeal.length ? 'present' : 'absent' },
          { id: 'no-hurting-officer', requirement: '不见伤官',
            status: exposedHurtOfficer.length ? 'absent' : hiddenHurtOfficer ? 'undetermined' : 'present' },
          { id: 'kill-controls-blade', requirement: '七杀实际制刃且未被合去', status: 'undetermined' },
        ],
        text: '阳刃露刃用杀，另见财或印透',
        detail: (() => {
          const shaStems = new Set(ctx.visibleByGod('七杀').map(item => item.stem));
          const bladeShaPairs = ctx.combinationsForGods('七杀').filter(pair => {
            const other = ctx.facts.visible.find(item => item.stem === pair.with);
            return other?.tenGod === '劫财' && shaStems.has(pair.stem);
          });
          const bladeRisk = bladeShaPairs.length
            ? `；刃透劫财与七杀有天干五合记录（${bladeShaPairs.map(pair => `${pair.stem}杀与${pair.with}劫${pair.columns}`).join('、')}），第44篇“阳刃露煞，透刃无成”所述贪合失制风险命中结构，实际合去/合化与制刃效果仍待核`
            : '';
          return `七杀路候选：七杀透；财${exposedWealth.length ? `透（${[...new Set(exposedWealth)].join('、')}）` : '未透'}、印${exposedSeal.length ? `透（${[...new Set(exposedSeal)].join('、')}）` : '未透'}；${hurtOfficerDetail}${bladeRisk}。七杀是否为用、制刃/化杀及财印位置作用仍须核验。`;
        })(),
        reason: '原文分别有用官与露刃用杀两路；第44篇明言刃透可能合杀而使制刃无功。这里只核七杀与劫财透干五合关系，不据关系共现判断合去、合化或作用结果，也不据此择定主路或断成格。',
        resolvableBy: ['确认此透劫是否为本命阳刃及与七杀的实际合绊/合化', '核七杀是否实际制刃及财印的生扶作用', '与官路及其他带忌、救应条件合并判断'],
        ...(openQuestions.length ? { openQuestions } : {}),
      });
      return routes;
    },
  },
  {
    id: 'cheng-ren-wu-wu-hua-yin',
    kind: '成',
    patterns: ['阳刃格'],
    text: '戊生午月，干透丙火，支会火局，则化刃为印；官或煞透，则去刃存印，格愈清。',
    source: CLASSIC_SOURCE('论阳刃', 44),
    test: ctx => {
      const route = wuWuMonthFireSealRoute(ctx);
      if (route.status === 'unknown') return {
        candidate: true,
        verifiedSubconditions: [
          { id: 'chart-input-complete', requirement: '四柱与藏干足供核火局', status: 'undetermined',
            reason: route.reason },
        ],
        detail: `午月戊土化刃为印路线的事实资料不完整：${route.reason}；本轮不作未见论。`,
        reason: '化刃条件依赖四支和藏干完整性；缺失输入不能视为条件不成立。',
      };
      if (route.status !== 'matched') return null;
      const exposedOfficerKill = ctx.visibleByGod('正官', '七杀');
      return {
        candidate: true,
        text: '戊午月刃会火化印候选',
        verifiedSubconditions: [
          { id: 'wu-wu-month', requirement: '戊日午月', status: 'present' },
          { id: 'bing-seal-exposed', requirement: '丙偏印透干', status: 'present',
            evidence: route.exposedBingSeal.map(occurrenceName) },
          { id: 'complete-fire-bureau', requirement: '月支参与完整火局', status: 'present',
            evidence: route.fireBureau.map(item => item.name) },
          { id: 'fire-blade-transforms-to-seal', requirement: '化刃为印实际成立', status: 'undetermined' },
          { id: 'officer-or-kill-removes-blade', requirement: '官杀去刃存印',
            status: exposedOfficerKill.length ? 'undetermined' : 'absent',
            evidence: exposedOfficerKill.map(occurrenceName) },
        ],
        detail: `日主戊、午月、丙偏印透，且月支参与${route.fireBureau.map(item => item.name).join('、')}火局结构；对应第44篇“化刃为印”条件。${exposedOfficerKill.length ? `另见官杀透（${exposedOfficerKill.map(item => `${item.stem}${item.tenGod}`).join('、')}），原文谓可去刃存印` : '未见官杀透，原文“官或煞透则去刃存印”的后续条件未满足/待核'}。这些结构只列候选，不证明午火化印、刃已化去或格局已清。`,
        reason: '古籍所述“支会火局”“化刃为印”属作用/化气判断；程序仅核日干、月支、丙透及完整火局，不把三合三会结构等同真实化局。',
        resolvableBy: ['核午月戊土刃化印是否需专门化气条件及全局无破', '核火局是否实际化成、刃是否转印', '若官杀透，核去刃存印及财杀并透禁例'],
      };
    },
  },
  {
    id: 'ji-ren-hua-yin-cai-sha-bing-tou',
    kind: '带忌',
    patterns: ['阳刃格'],
    text: '化刃为印，财煞并透露，则犯去印存煞之忌。',
    source: CLASSIC_SOURCE('论阳刃', 44),
    test: ctx => {
      const route = wuWuMonthFireSealRoute(ctx);
      if (route.status === 'unknown') return null;
      if (route.status !== 'matched' || !ctx.sees('正财', '偏财') || !ctx.sees('七杀')) return null;
      return {
        candidate: true,
        text: '午月戊土刃化印候选中财杀并透带忌结构',
        verifiedSubconditions: [
          { id: 'fire-seal-route-structure', requirement: '戊午月、丙透、支会火局', status: 'present',
            evidence: route.fireBureau.map(item => item.name) },
          { id: 'wealth-and-kill-exposed', requirement: '财煞并透', status: 'present',
            evidence: [...ctx.visibleByGod('正财', '偏财'), ...ctx.visibleByGod('七杀')].map(occurrenceName) },
          { id: 'wealth-removes-seal-preserves-kill', requirement: '去印存煞实际成立', status: 'undetermined' },
        ],
        detail: `戊日午月、丙偏印透且月支参与火局结构，同时财透（${ctx.visibleByGod('正财', '偏财').map(item => item.stem).join('、')}）、七杀透（${ctx.visibleByGod('七杀').map(item => item.stem).join('、')}）；对应第44篇“财煞并透露”禁例结构。是否实际去印存杀、是否已符合化刃为印前提及其是否破格，均未判。`,
        reason: '财杀并透只在本条所述化刃为印路线结构成立时提示；程序不以共现直接断格败。',
        resolvableBy: ['先核化刃为印条件是否实际成立', '核财是否损印存杀及作用方向', '与相应成格/败格条件及救应作用链合并判断'],
      };
    },
  },
  {
    id: 'cheng-ren-yong-cai-shi-shang',
    kind: '成',
    patterns: ['阳刃格'],
    text: '阳刃用财，财根深而用伤食，以转刃生财，可就富。',
    source: CLASSIC_SOURCE('论阳刃', 44),
    test: ctx => {
      if (ctx.sees('正官', '七杀')) return null;
      if (!ctx.has('正财', '偏财') || !ctx.has('食神', '伤官')) return null;
      const wealth = ctx.visibleByGod('正财', '偏财');
      const output = ctx.visibleByGod('食神', '伤官');
      const verifiedRoute = bladeUsesOutputToFeedWealth(ctx);
      if (verifiedRoute) {
        const { blade, wealth: selectedWealth, output: selectedOutput, wealthRoots, outputRoots } = verifiedRoute;
        const chain = `${occurrenceName(blade)}生${occurrenceName(selectedOutput)}，再生同一${occurrenceName(selectedWealth)}`;
        return {
          verifiedCondition: true, evidenceScope: 'project_blade_output_feeds_rooted_wealth',
          detail: `${chain}。透刃通月令，食伤在${outputRoots.map(key => POSITION_COLUMNS[key]).join('、')}有同干根，财在${wealthRoots.map(key => POSITION_COLUMNS[key]).join('、')}有同干本气根，三干无合绊。`,
          reason: '本气财根、月刃同干透出和唯一有根食伤转刃生财，是第44篇的项目充分条件；官杀与透印另成路径时单独处理。',
          verifiedSubconditions: [
            { id: 'wealth-deep-root', requirement: '透财得未受扰的同干本气根（项目充分条件）', status: 'present', evidence: wealthRoots },
            { id: 'food-transforms-blade-generates-wealth', requirement: '有根食伤接通月刃与同一透财', status: 'present', evidence: [chain] },
          ],
        };
      }
      return {
        candidate: true,
        text: '阳刃用财、食伤转刃生财候选',
        verifiedSubconditions: [
          { id: 'wealth-present', requirement: '阳刃格见财', status: 'present',
            evidence: occurrencesByGod(ctx, '正财', '偏财').map(occurrenceName) },
          { id: 'food-or-hurt-present', requirement: '见食伤', status: 'present',
            evidence: occurrencesByGod(ctx, '食神', '伤官').map(occurrenceName) },
          { id: 'wealth-deep-root', requirement: '财根深', status: 'undetermined' },
          { id: 'food-transforms-blade-generates-wealth', requirement: '食伤实际转刃生财', status: 'undetermined' },
        ],
        detail: `盘中见财${wealth.length ? `透（${wealth.map(item => `${item.stem}${item.tenGod}`).join('、')}）` : '仅藏'}，并见食伤${output.length ? `透（${output.map(item => `${item.stem}${item.tenGod}`).join('、')}）` : '仅藏'}；对应第44篇阳刃用财路线的必要结构线索。财是否根深、食伤是否实际转刃生财及全局能否取富贵未核。`,
        reason: '原文明确要求“财根深”“用伤食”“转刃生财”；星神存在只构成候选，不证明根深或生化链成立。',
        resolvableBy: ['核财星根气深浅及藏透位置', '核伤食是否实际泄刃生财', '核是否受官杀制刃路线及财刃相搏条件影响'],
      };
    },
  },
  {
    id: 'bai-ren-cai-wu-shi-shang',
    kind: '败',
    patterns: ['阳刃格'],
    text: '阳刃用财，不能以伤食转刃生财，则刃与财相搏，不成局。',
    source: CLASSIC_SOURCE('论阳刃', 44),
    test: ctx => {
      if (ctx.sees('正官', '七杀')) return null;
      if (!ctx.has('正财', '偏财') || ctx.has('食神', '伤官')) return null;
      const wealth = ctx.visibleByGod('正财', '偏财');
      return {
        candidate: true,
        text: '阳刃见财而未见食伤转化、刃财相搏风险候选',
        verifiedSubconditions: [
          { id: 'wealth-present', requirement: '阳刃格见财', status: 'present',
            evidence: occurrencesByGod(ctx, '正财', '偏财').map(occurrenceName) },
          { id: 'food-hurt-absent', requirement: '全盘未见食伤', status: 'present' },
          { id: 'wealth-used', requirement: '确以财为用', status: 'undetermined' },
          { id: 'blade-wealth-clash', requirement: '刃财实际相搏且无他法转化', status: 'undetermined' },
        ],
        detail: `盘中见财${wealth.length ? `透（${wealth.map(item => `${item.stem}${item.tenGod}`).join('、')}）` : '仅藏'}，完整透藏事实未见食神/伤官；对应第44篇“刃与财相搏，不成局”所述风险入口。原文“用财”前提、透藏范围及是否另有转化/救应仍待核，不直接计格败。`,
        reason: '“不然”承接财根深、用伤食转刃生财的条件；缺少食伤只是该路线不具备明显转化线索，不足以单独确认刃财相搏已经发生。',
        resolvableBy: ['核本盘是否确以财为用及财根深浅', '核是否存在其他转刃生财路径或岁运救应', '核刃与财实际相搏的古籍判据后再判格败'],
      };
    },
  },
  {
    id: 'cheng-lu-guan-cai-yin',
    kind: '成',
    requiredMonthMode: 'lu-jie',
    patterns: ['建禄格', '月劫格'],
    source: CLASSIC_SOURCE('论建禄月劫', 46),
    text: '透官而逢财印，建禄月劫之格成也；官用财助、印护，财印并见须官隔之。',
    test: ctx => {
      const officers = ctx.visibleByGod('正官');
      if (!officers.length) return null;
      const wealth = ctx.visibleByGod('正财', '偏财');
      const seals = ctx.visibleByGod('正印', '偏印');
      const positions = { year: 0, month: 1, day: 2, hour: 3 };
      const labels = item => `${item.position}${item.stem}${item.tenGod}`;
      const wealthRoutes = wealth.flatMap(money => officers
        .filter(officer => stemGeneratesStem(money, officer))
        .map(officer => ({ money, officer })));
      const sealRoutes = seals.flatMap(seal => officers
        .filter(officer => stemGeneratesStem(officer, seal))
        .map(officer => ({ seal, officer })));
      const routeChecks = separated => [
        { id: 'officer-exposed', requirement: '正官透干', status: 'present',
          evidence: officers.map(occurrenceName) },
        { id: 'wealth-assists-officer', requirement: '透财生官方向',
          status: wealth.length ? wealthRoutes.length ? 'present' : 'undetermined' : 'not_applicable',
          evidence: wealthRoutes.map(({ money, officer }) => `${labels(money)}生${labels(officer)}`) },
        { id: 'officer-generates-seal', requirement: '透官生印方向',
          status: seals.length ? sealRoutes.length ? 'present' : 'undetermined' : 'not_applicable',
          evidence: sealRoutes.map(({ officer, seal }) => `${labels(officer)}生${labels(seal)}`) },
        { id: 'officer-between-wealth-seal', requirement: '财印并透时官居中隔开',
          status: separated },
      ];

      // The source distinguishes a wealth-assisting route from a seal-protecting
      // route. When both are visible it gives an additional explicit constraint:
      // 官 must separate them so 财 and 印 do not injure one another.
      if (wealth.length && seals.length) {
        const separated = wealthRoutes.flatMap(({ money, officer }) => sealRoutes
          .filter(route => route.officer.stem === officer.stem
            && ((positions[money.key] < positions[officer.key] && positions[officer.key] < positions[route.seal.key])
              || (positions[route.seal.key] < positions[officer.key] && positions[officer.key] < positions[money.key])))
          .map(route => ({ money, officer, seal: route.seal })));
        if (separated.length) {
          const routes = separated.map(({ money, officer, seal }) =>
            `${labels(money)}生${labels(officer)}、${labels(officer)}生${labels(seal)}，官位于财印之间`).join('；');
          return {
            verifiedCondition: true,
            verifiedSubconditions: routeChecks('present'),
            evidenceScope: 'source_stated_route_conditions',
            source: CLASSIC_SOURCE('论建禄月劫', 46),
            detail: `建禄/月劫用官，财助与印护两路均见明确天干相生关系，且官居财印之间（${routes}）；符合第46篇“有官而兼带财印……只要以官隔之，使财印两不相伤”的明列结构条件。此判定只就该条的成格条件落点；其他本格成败专条与全局争议仍须继续检查。`,
          };
        }
        return {
          candidate: true,
          verifiedSubconditions: routeChecks('absent'),
          text: '建禄月劫透官、财印并见而官未证隔开候选',
          detail: `正官、财、印均透（财透${wealth.map(item => item.stem).join('、')}；印透${seals.map(item => item.stem).join('、')}）；财助官关系${wealthRoutes.length ? '可见' : '未核到'}、官印相生关系${sealRoutes.length ? '可见' : '未核到'}，但未见官位于财印之间；第46篇要求“以官隔之，使财印两不相伤”，不得仅据三者共见判成。`,
          reason: '双路并见时必须满足本篇明示的位置条件；没有位置证据时保留候选。',
          source: CLASSIC_SOURCE('论建禄月劫', 46),
        };
      }

      if (wealth.length) {
        if (wealthRoutes.length) return {
          verifiedCondition: true,
          verifiedSubconditions: routeChecks('not_applicable'),
          evidenceScope: 'source_stated_route_conditions',
          source: CLASSIC_SOURCE('论建禄月劫', 46),
          detail: `建禄/月劫透正官，另见财透并有财生官的天干关系（${wealthRoutes.map(({ money, officer }) => `${labels(money)}生${labels(officer)}`).join('、')}）；符合第46篇“有用官而财助”的明列路线。`,
        };
        return { candidate: true, verifiedSubconditions: routeChecks('not_applicable'),
          text: '禄劫用官、财助关系待核', detail: '正官与财星透出，但当前盘面未核到财生官的天干关系；仅见共透不据此判成。', source: CLASSIC_SOURCE('论建禄月劫', 46) };
      }
      if (seals.length) {
        if (sealRoutes.length) return {
          verifiedCondition: true,
          verifiedSubconditions: routeChecks('not_applicable'),
          evidenceScope: 'source_stated_route_conditions',
          source: CLASSIC_SOURCE('论建禄月劫', 46),
          detail: `建禄/月劫透正官，另见印透并有官生印的天干关系（${sealRoutes.map(({ officer, seal }) => `${labels(officer)}生${labels(seal)}`).join('、')}）；符合第46篇“有用官而印护”的明列路线。`,
        };
        return { candidate: true, verifiedSubconditions: routeChecks('not_applicable'),
          text: '禄劫用官、印护关系待核', detail: '正官与印星透出，但当前盘面未核到官生印的天干关系；仅见共透不据此判成。', source: CLASSIC_SOURCE('论建禄月劫', 46) };
      }
      return null;
    },
  },
  {
    id: 'cheng-lu-cai-shi-shang',
    kind: '成',
    requiredMonthMode: 'lu-jie',
    patterns: ['建禄格', '月劫格'],
    text: '透财而逢食伤，建禄月劫之格成也。',
    test: ctx => {
      // A family-name gate alone can misclassify a four-storehouse “月劫”
      // selection as a true 建禄/月劫 month. Require the month fact itself.
      if (!ctx.facts.luMonth && !ctx.facts.monthRobbery) return null;
      const wealth = ctx.visibleByGod('正财', '偏财');
      const food = ctx.visibleByGod('食神', '伤官');
      if (!wealth.length || !food.length) return null;
      const routes = food.flatMap(source => wealth
        .filter(target => stemGeneratesStem(source, target))
        .map(target => `${source.position}${source.stem}${source.tenGod}生${target.position}${target.stem}${target.tenGod}`));
      const checks = [
        { id: 'lu-jie-month', requirement: '建禄或月劫月令事实', status: 'present' },
        { id: 'wealth-exposed', requirement: '财透干', status: 'present', evidence: wealth.map(occurrenceName) },
        { id: 'food-hurt-exposed', requirement: '食伤透干', status: 'present', evidence: food.map(occurrenceName) },
        { id: 'food-hurt-generates-wealth', requirement: '透食伤生透财方向',
          status: routes.length ? 'present' : 'undetermined', evidence: routes },
      ];
      if (!routes.length) return {
        candidate: true,
        verifiedSubconditions: checks,
        detail: `建禄/月劫月令事实成立，财与食伤均透，但未核到食伤生财的干上关系；第46篇“用财须带食伤”及化劫生财路线仍待查。`,
        reason: '星神共透不等于食伤实际化劫生财；当前关系事实未证明该生向。',
      };
      return {
        verifiedCondition: true,
        verifiedSubconditions: checks,
        evidenceScope: 'source_stated_route_conditions',
        source: CLASSIC_SOURCE('论建禄月劫', 46),
        detail: `建禄/月劫月令事实成立，透财与透食伤并见，且有明确食伤生财的天干生向（${routes.join('、')}）；符合第10篇“透财而逢食伤”及第46篇“禄劫用财，须带食伤……始可转劫生财”的明列路线条件。该命中不替代其余带忌、格局主线冲突与全局成败判断。`,
      };
    },
  },
  {
    id: 'cheng-lu-sha-zhi',
    kind: '成',
    requiredMonthMode: 'lu-jie',
    patterns: ['建禄格', '月劫格'],
    text: '透煞而遇制伏，建禄月劫之格成也。',
    test: ctx => {
      if (!ctx.sees('七杀') || !ctx.has('食神', '伤官')) return null;
      const directControl = ['食神', '伤官'].some(god => ctx.stemOvercomesGod(god, '七杀'));
      return {
        candidate: true,
        detail: `七杀透而盘中见食伤（${ctx.sees('食神', '伤官') ? '食伤透' : '食伤仅藏'}）；${directControl ? '透干间已有食伤克七杀的关系事实' : '尚未见透干食伤克七杀的关系事实'}；是否达到“制伏七杀”、制化是否过度及制神力量未核。`,
        verifiedSubconditions: [
          { id: 'kill-exposed', requirement: '七杀透干', status: 'present',
            evidence: ctx.visibleByGod('七杀').map(occurrenceName) },
          { id: 'food-hurt-present', requirement: '食伤入局', status: 'present',
            evidence: occurrencesByGod(ctx, '食神', '伤官').map(occurrenceName) },
          { id: 'visible-control-direction', requirement: '透食伤克透杀方向',
            status: directControl ? 'present' : 'undetermined' },
          { id: 'kill-effectively-restrained', requirement: '七杀实际制伏得宜', status: 'undetermined' },
        ],
        reason: '原文要求“透煞而遇制伏”；只见食伤不等于制伏，透干相克也未证明七杀已制得其宜，故仍只列候选。',
      };
    },
  },
  {
    id: 'ZQ46-16',
    kind: '成',
    requiredMonthMode: 'lu-jie',
    patterns: ['建禄格', '月劫格'],
    source: CLASSIC_SOURCE('论建禄月劫', 46),
    text: '其禄劫之格，无财官而用伤食，泄其太过，亦为秀气。唯春木秋金，用之则贵，盖木逢火则明，金生水则灵。',
    test: ctx => {
      const visibleOutput = ctx.visibleByGod('食神', '伤官');
      const hiddenOutput = ctx.hiddenByGod('食神', '伤官');
      if (!visibleOutput.length && !hiddenOutput.length) return null;

      // 本段只写「无财官」，没有写「无财官煞」。同篇其他条文会把
      // 七杀明确称作「煞」，故见七杀而未见财/正官时不能静默排除此路；
      // 但“官”是否在此泛指官杀仍有语义分歧，只保留候选，不升级成格。
      const visibleWealthOfficial = ctx.visibleByGod('正财', '偏财', '正官');
      if (visibleWealthOfficial.length) return null;
      const visibleSha = ctx.visibleByGod('七杀');

      const hiddenWealthOfficer = ctx.hiddenByGod('正财', '偏财', '正官', '七杀');
      const monthBranch = ctx.facts.monthBranch;
      const pillarLabels = { year: '年干', month: '月干', day: '日干', hour: '时干' };
      const springWood = ctx.facts.dayElement === '木' && ['寅', '卯', '辰'].includes(monthBranch);
      const autumnMetal = ctx.facts.dayElement === '金' && ['申', '酉', '戌'].includes(monthBranch);
      const seasonalTrack = springWood ? '春木用火，原文谓木逢火则明'
        : autumnMetal ? '秋金用水，原文谓金生水则灵' : null;
      const [output] = visibleOutput;
      let outputUseEvidence = [];
      if (output && visibleOutput.length === 1 && !visibleSha.length && !hiddenWealthOfficer.length
        && hiddenFactsIntegrity(ctx.facts).complete && exposedUnbound(ctx, output)) {
        const outputRoots = stableRootKeys(ctx, output.stem);
        const bodyRoots = stableRootKeys(ctx, ctx.facts.dayStem);
        const adjacentSeal = ctx.visibleByGod('正印', '偏印').filter(seal =>
          stableRootKeys(ctx, seal.stem, true).length > 0 && exposedUnbound(ctx, seal)
          && Math.abs(POSITION_ORDER.indexOf(seal.key) - POSITION_ORDER.indexOf(output.key)) === 1);
        outputUseEvidence = [
          ...(outputRoots.length ? [] : [`${occurrenceName(output)}缺少未受刑冲害破的同干根`]),
          ...(bodyRoots.includes('month') && bodyRoots.includes('day') ? [] : ['月、日两支未同时确认日主同干稳根']),
          ...(ctx.sees('比肩', '劫财') ? [] : ['日主以外未见透比劫']),
          ...adjacentSeal.map(seal => `${occurrenceName(seal)}与${occurrenceName(output)}相邻，有根透印可能制此食伤`),
        ];
        if (outputRoots.length > 0 && bodyRoots.includes('month') && bodyRoots.includes('day')
          && ctx.sees('比肩', '劫财') && adjacentSeal.length === 0
          && stemGeneratesStem({ stem: ctx.facts.dayStem }, output)) {
          const evidence = `${occurrenceName(output)}通根于${outputRoots.map(key => POSITION_COLUMNS[key]).join('、')}`;
          return {
            verifiedCondition: true, evidenceScope: 'project_lu_jie_output_without_wealth_officer',
            absenceRequirements: ['正财', '偏财', '正官', '七杀'], absenceScope: 'whole_chart',
            detail: `禄劫得月令与日坐同干根，另有比劫明透。透藏无财官杀；${evidence}，未合、无邻位有根透印制食伤，本条取此泄身。${seasonalTrack ? `${seasonalTrack}，属于本篇所举季节范围。` : ''}`,
            reason: '月令与日坐同干根、唯一透食伤通根且不受合绊或邻位透印干扰，是项目核定「泄其太过」的保守充分条件。',
            verifiedSubconditions: [
              { id: 'lu-jie-day-month-roots', requirement: '月日两支有日主同干稳根', status: 'present', evidence: bodyRoots },
              { id: 'food-as-use-and-drain', requirement: '唯一透食伤为用并泄同一日主', status: 'present', evidence: [evidence] },
              { id: 'seasonal-distinction', requirement: '春木/秋金所举季节', status: seasonalTrack ? 'present' : 'absent', evidence: seasonalTrack ? [seasonalTrack] : [] },
            ],
          };
        }
      }
      return {
        candidate: true,
        absenceRequirements: ['正财', '偏财', '正官'],
        absenceScope: 'exposed',
        detail: `第46篇禄劫用伤食路线结构候选：${visibleOutput.length
          ? `透${visibleOutput.map(item => `${item.stem}${item.tenGod}`).join('、')}`
          : `仅藏${hiddenOutput.map(item => `${item.position}${item.stem}${item.tenGod}`).join('、')}`}；未见透财官${hiddenWealthOfficer.length
          ? `，但藏${hiddenWealthOfficer.map(item => `${item.position}${item.stem}${item.tenGod}`).join('、')}，“无财官”是否包括藏干待核`
          : '，完整透藏事实未见财官'}${visibleSha.length
          ? `；另见透七杀${visibleSha.map(item => `${item.stem}（${pillarLabels[item.key] ?? item.key}）`).join('、')}，“无财官”中的“官”是否兼指七杀待核`
          : ''}。${seasonalTrack ? `命局满足原文所举${seasonalTrack}的季节/五行结构，但是否确“用伤食”仍未判。` : '未落入原文特别举出的“春木秋金”条件，不能套用该贵显语。'}`,
        reason: '本条核对禄劫格、财官透藏、食伤透藏与原文春木/秋金的字面条件；“用伤食”是用神关系，不能以食伤存在代替。原文写“无财官”而同篇另称七杀为“煞”，是否把“官”泛指官杀尚未裁定；本规则仅保留候选，不计格成。',
        verifiedSubconditions: [
          { id: 'lu-jie-pattern', requirement: '建禄/月劫格', status: 'present' },
          { id: 'visible-food-output', requirement: '食伤透干', status: visibleOutput.length ? 'present' : 'absent', evidence: visibleOutput.map(item => `${item.stem}${item.tenGod}`) },
          { id: 'hidden-food-output', requirement: '食伤藏支', status: hiddenOutput.length ? 'present' : 'absent', evidence: hiddenOutput.map(item => `${item.position}${item.stem}${item.tenGod}`) },
          { id: 'visible-wealth-officer-absence', requirement: '无透财/正官', status: 'present', evidence: ['未见正财、偏财、正官透干'] },
          { id: 'visible-seven-kill-scope', requirement: '“无财官”是否排除透七杀', status: visibleSha.length ? 'undetermined' : 'absent', evidence: visibleSha.map(item => `${item.stem}七杀（${pillarLabels[item.key] ?? item.key}）`) },
          { id: 'hidden-wealth-officer-scope', requirement: '“无财官”是否排除藏干', status: hiddenWealthOfficer.length ? 'undetermined' : 'absent', evidence: hiddenWealthOfficer.map(item => `${item.position}${item.stem}${item.tenGod}`) },
          { id: 'food-as-use-and-drain', requirement: '确以食伤为用并泄太过', status: 'undetermined', evidence: outputUseEvidence },
          { id: 'seasonal-distinction', requirement: '春木/秋金贵显条件', status: seasonalTrack ? 'present' : 'absent', evidence: seasonalTrack ? [seasonalTrack] : [] },
        ],
        openQuestions: ['“无财官”是否排除藏干财官', '“无财官”中的“官”是否兼指七杀', '食伤是否确为本格所用并能泄其太过', '“春木秋金”季节范围与五行适用条件'],
      };
    },
  },

  {
    id: 'ZQ36-COMBINE-WEALTH-PRESERVE-FOOD',
    kind: '成',
    ruleNature: 'project_condition',
    patterns: ['正印格', '偏印格'],
    source: { ...CLASSIC_SOURCE('论印绶', 36), locator: 'knowledge/classics/sources/ziping-wz/chapter-036.txt:64-67' },
    text: '若合财存食，又可类推矣。',
    test: ctx => {
      const wealth = ctx.visibleByGod('正财', '偏财');
      const seals = ctx.visibleByGod('正印', '偏印');
      const food = ctx.visibleByGod('食神');
      if (!hiddenFactsIntegrity(ctx.facts).complete || wealth.length !== 1 || seals.length !== 1 || food.length !== 1
        || ctx.sees('伤官', '正官', '七杀')) return null;
      const [money] = wealth;
      const [seal] = seals;
      const [output] = food;
      const monthSeal = ctx.facts.hidden?.month?.[0];
      if (!['正印', '偏印'].includes(monthSeal?.tenGod) || monthSeal.stem === seal.stem) return null;
      const outputRoots = stableRootKeys(ctx, output.stem);
      const bodyRoots = stableRootKeys(ctx, ctx.facts.dayStem);
      const sealRoots = stableRootKeys(ctx, seal.stem);
      const moneyRoots = stableRootKeys(ctx, money.stem);
      const sameOutputControl = ctx.visibleControlPairs(['正印', '偏印'], ['食神'])
        .some(pair => pair.from.key === seal.key && pair.to.key === output.key);
      if (!onlyAdjacentPair(ctx, money, seal) || !sameOutputControl || !stemGeneratesStem({ stem: ctx.facts.dayStem }, output)) return null;
      const unresolved = [
        ...(stableRootKeys(ctx, monthSeal.stem).includes('month') ? [] : ['月令印根受扰，不能确认存印']),
        ...(exposedUnbound(ctx, output) ? [] : ['同一食神另涉五合']),
        ...(sealRoots.length ? [] : ['参与合财的透印缺同干稳根']),
        ...(moneyRoots.length ? [`透财仍有独立稳根在${moneyRoots.map(key => POSITION_COLUMNS[key]).join('、')}`] : []),
        ...(outputRoots.length || bodyRoots.length ? [] : ['食神同干稳根与生扶它的日主稳根均未确认']),
      ];
      if (unresolved.length > 0) return {
        candidate: true, detail: `${occurrenceName(money)}与${occurrenceName(seal)}有相邻单合，所涉食神为${occurrenceName(output)}；${unresolved.join('；')}。`,
        openQuestions: unresolved,
        verifiedSubconditions: [{ id: 'wealth-seal-combination', requirement: '单合发生在原先克该食神的同一透印', status: 'present' }],
      };
      const detail = `${occurrenceName(money)}与相邻${occurrenceName(seal)}单合；该透印原克的正是${occurrenceName(output)}。透财无稳定独立同干根，月令${monthSeal.stem}印未入此合，食神不受合并得${outputRoots.length ? '同干根' : '有根日主生扶'}。`;
      return {
        verifiedCondition: true, evidenceScope: 'project_combines_wealth_preserves_food',
        detail,
        reason: '按第36篇合财存食角色关系逐柱取证。单合与透财无独立稳根仅作为本路线的项目充分条件，合化另判。',
        verifiedSubconditions: [
          { id: 'wealth-combines-seal-preserves-food', requirement: '同一透印合财后存未受合的食神', status: 'present', evidence: [detail] },
          { id: 'unbound-month-seal', requirement: '另有稳定月令印且未入此合', status: 'present', evidence: [`月柱${monthSeal.stem}`] },
        ],
      };
    },
  },
  {
    id: 'ZQ36-OUTPUT-FEEDS-LIGHT-WEALTH',
    kind: '带忌',
    ruleNature: 'project_condition',
    patterns: ['正印格', '偏印格'],
    source: { ...CLASSIC_SOURCE('论印绶', 36), locator: 'knowledge/classics/sources/ziping-wz/chapter-036.txt:61' },
    text: '即或印重财轻而兼露伤食，财与食相生，轻而不轻，即可就富，亦不贵矣。然亦有带食而贵者，何也？',
    test: ctx => {
      const result = lightWealthAgainstRootedSeal(ctx);
      if (result?.wealthFeeders.length !== 1) return null;
      const { wealth, root, wealthFeeders: [output] } = result;
      const action = `${occurrenceName(output)}通根，生同一${occurrenceName(wealth)}`;
      return {
        verifiedCondition: true, evidenceScope: 'project_rooted_seal_light_wealth_fed_by_output',
        detail: `${occurrenceName(wealth)}原只见${occurrenceName(root)}一个余气根；${action}，不能沿用“财透根轻且无生财”的成格条件。`,
        reason: '仅落实本条食伤增益同一轻财的带忌；同篇明言另有带食而贵者，财食去留与整盘成败、高低另判。',
        verifiedSubconditions: [
          { id: 'wealth-light-before-output', requirement: '月印稳固、透财仅一同干余气根', status: 'present', evidence: [occurrenceName(root)] },
          { id: 'output-feeds-same-light-wealth', requirement: '同一透财得唯一有稳根透食伤所生', status: 'present', evidence: [action] },
        ],
      };
    },
  },

  // ── 败 ────────────────────────────────────────────────
  {
    id: 'ZQ14-02',
    kind: '败',
    patterns: ['伤官格'],
    source: { ...CLASSIC_SOURCE('论用神成败救应', 14),
      locator: 'knowledge/classics/sources/ziping-wz/chapter-014.txt:21',
      textLayer: '电子录文，正文与注文层级待核' },
    text: '是故化伤为财，格之成也，然辛生亥月，透丁为用，卯未会财，乃以党煞，因成得败矣。',
    test: ctx => {
      const facts = ctx.facts;
      if (tenGod(facts.dayStem, facts.monthHidden?.[0]?.stem) !== '伤官') return null;
      const exposedSha = ctx.visibleByGod('七杀');
      if (!exposedSha.length) return null;
      const wealthBureaus = (facts.combinations ?? []).filter(combo => combo.involvesMonth
        && STEMS.some(stem => STEM_ELEMENT[stem] === combo.element
          && ['正财', '偏财'].includes(tenGod(facts.dayStem, stem))));
      if (!wealthBureaus.length) return null;
      const completeWealthBureaus = wealthBureaus.filter(combo => combo.complete);
      const sourceExample = facts.dayStem === '辛' && facts.monthBranch === '亥'
        && exposedSha.some(star => star.stem === '丁')
        && completeWealthBureaus.some(combo => combo.branches?.every(branch => ['亥', '卯', '未'].includes(branch)));
      return {
        candidate: true,
        verifiedCondition: true,
        evidenceScope: sourceExample ? 'classical_positional_example'
          : completeWealthBureaus.length ? 'program_bureau_analogy' : 'partial_wealth_bureau',
        verifiedSubconditions: [
          { condition: '月令本气伤官', evidence: `${facts.monthBranch}月${facts.monthHidden?.[0]?.stem}伤官` },
          { condition: '月支参与财局组合', evidence: wealthBureaus.map(combo => combo.label).join('、'),
            status: completeWealthBureaus.length ? 'present' : 'undetermined' },
          { condition: '七杀透干', evidence: exposedSha.map(star => `${star.position}${star.stem}七杀`).join('、') },
        ],
        detail: `月令伤官、${wealthBureaus.map(combo => combo.label).join('、')}${completeWealthBureaus.length ? '成财局' : '仅为财局半合/半会候选'}，另有${exposedSha.map(star => `${star.position}${star.stem}七杀`).join('、')}；财生杀方向可核，局是否已成另判。`,
        reason: sourceExample
          ? '本盘命中第14篇辛亥、丁杀、亥卯未财局的原文例式；但全局财是否确实党杀、食伤制杀及救应有无仍须核，不以共见直接判格败。'
          : completeWealthBureaus.length
            ? '按第14篇“财局党煞”作同构类推，并非原文逐字列举；财杀作用链、原格是否先成以及救应均须另核，故只列败格候选。'
            : '只见月支参与财局半合或半会，不能按完整成局断财党煞；原格是否先成、财杀作用链及救应均未确认。',
      };
    },
  },
  {
    id: 'bai-guan-shang',
    kind: '败',
    patterns: ['正官格'],
    text: '官逢伤克刑冲，官格败也。',
    test: ctx => {
      const directDamage = ctx.visibleControlPairs(['伤官'], ['正官']);
      const directCandidate = directDamage.length ? {
        candidate: true,
        verifiedCondition: true,
        failureCause: 'stem_hurt_officer',
        affectedTargets: [...new Set(directDamage.map(({ to }) => `stem:${to.key}`))],
        verifiedSubconditions: [
          { id: 'hurt-controls-same-officer', requirement: '透伤官克透正官', status: 'present',
            evidence: directDamage.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'officer-actually-damaged', requirement: '格中正官实际受损', status: 'undetermined' },
        ],
        detail: `透出伤官与正官，且四柱干上存在伤官五行克正官的直接作用关系（${directDamage.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`).join('、')}）；满足本条“官逢伤克”的可核子条件。`,
        reason: '只确认原文“伤克”关系事实；格神损伤的全盘轻重、另见制化及救应是否有效，仍须独立核验，不由此条单独替代总成败判断。',
        resolvableBy: ['jiu-guan-shang-yin'],
      } : null;
      // The source says “官逢伤克”, not merely “见伤官”. Still, when both
      // ten-gods occur in the complete chart and one side is hidden, omitting
      // the route entirely makes those charts look as if the clause was
      // checked and absent. Preserve it as a latent interaction candidate;
      // hidden co-presence is not promoted to a failure hit.
      let latentCandidate = null;
      if (!directCandidate && ctx.has('正官') && ctx.has('伤官')) {
        const hiddenOfficer = ctx.hiddenByGod('正官');
        const hiddenHurt = ctx.hiddenByGod('伤官');
        const visibleOfficer = ctx.visibleByGod('正官');
        const visibleHurt = ctx.visibleByGod('伤官');
        const columnName = key => ({ year: '年干', month: '月干', hour: '时干' })[key] ?? key;
        const locations = [
          ...visibleOfficer.map(item => `${columnName(item.key)}透${item.stem}正官`),
          ...hiddenOfficer.map(item => `${item.position}${ctx.facts.branches?.[item.key] ?? ''}藏${item.stem}正官`),
          ...visibleHurt.map(item => `${columnName(item.key)}透${item.stem}伤官`),
          ...hiddenHurt.map(item => `${item.position}${ctx.facts.branches?.[item.key] ?? ''}藏${item.stem}伤官`),
        ];
        latentCandidate = {
          candidate: true,
          failureCause: 'latent_hurt_officer',
          affectedTargets: visibleOfficer.map(item => `stem:${item.key}`),
          verifiedSubconditions: [
            { id: 'officer-and-hurt-coexist', requirement: '正官伤官透藏同见', status: 'present',
              evidence: locations },
            { id: 'hidden-stem-acts-on-officer', requirement: '藏干伤官实际作用于官', status: 'undetermined' },
          ],
          detail: `透藏事实见正官与伤官（${locations.join('、')}），但未确认二者形成直接伤克作用；仅列“官逢伤克”待核候选。`,
          reason: '藏干同见不等于伤官已实际损官；须核透藏位置、作用关系、官星受损及印星救应，不计格败。',
          resolvableBy: ['jiu-guan-shang-yin'],
        };
      }
      const officerDamagingBranches = ctx.damaged.filter(item => ['六冲', '相刑'].includes(item.type));
      const branchCandidate = officerDamagingBranches.length > 0 ? {
        candidate: true,
        failureCause: 'month_branch_clash',
        affectedTargets: ['branch:month'],
        verifiedSubconditions: [
          { id: 'month-clash-or-punishment', requirement: '月支刑冲', status: 'present',
            evidence: officerDamagingBranches.map(item => `${item.type}（${item.columns}，${item.characters}）`) },
          { id: 'officer-damaged-by-branch', requirement: '刑冲实际损官', status: 'undetermined' },
        ],
        detail: `月支逢${officerDamagingBranches.map(item => item.type).join('、')}；该关系是否损及正官仍待核。`,
        reason: '月支刑冲先作关系事实；须确认是否实际伤及本格官星，并核对会合、透印等救应。',
        resolvableBy: ['jiu-xingchong-huihe'],
      } : null;
      const causes = [directCandidate, latentCandidate, branchCandidate].filter(Boolean);
      return causes.length ? causes : null;
    },
  },
  {
    id: 'bai-cai-qing-bi-zhong',
    kind: '败',
    patterns: ['正财格', '偏财格'],
    ruleNature: 'program_heuristic',
    text: '财轻比重，财格败也。',
    test: ctx => {
      if (!ctx.has('正财', '偏财') || !ctx.has('比肩', '劫财')) return null;
      const wealthWeight = ctx.weightOf('正财') + ctx.weightOf('偏财');
      const peerWeight = ctx.weightOf('比肩') + ctx.weightOf('劫财');
      const threatenedWealth = ctx.has('劫财') ? ctx.visibleByGod('正财', '偏财') : [];
      return {
        candidate: true,
        ...(threatenedWealth.length ? { failureCause: 'wealth_threatened_by_robber',
          affectedTargets: threatenedWealth.map(item => `stem:${item.key}`) } : {}),
        detail: `盘面事实：${ctx.describeGods('正财', '偏财', '比肩', '劫财')}。原文“财轻比重”的轻重尺度未定；程序权重只供核对。`,
        reason: '原文“财轻比重”有定性条件，但项目权重阈值1.50未经古籍标定。只在财与比劫均有事实时保留候选，不以程序分数确认或排除格败。',
        verifiedSubconditions: [
          { id: 'wealth-present', requirement: '见财', status: 'present' },
          { id: 'peer-present', requirement: '见比劫', status: 'present' },
          { id: 'relative-light-heavy', requirement: '财轻比重', status: 'undetermined', wealthWeight, peerWeight, legacyProgramThreshold: 1.5, ruleNature: 'program_heuristic', classicalCutoff: null },
        ],
      };
    },
  },
  {
    id: 'bai-cai-tou-sha',
    kind: '败',
    patterns: ['正财格', '偏财格'],
    text: '财透七煞，财格败也。',
    test: ctx => {
      const chain = exposedWealthFeedsKilling(ctx);
      if (chain) return {
        verifiedCondition: true, evidenceScope: 'project_exposed_wealth_supports_kill',
        failureCause: 'wealth_exposed_with_kill', affectedTargets: [chain.target],
        detail: `${occurrenceName(chain.wealth)}生有根的${occurrenceName(chain.kill)}，财为月令而日主未取得承载充分结构；按项目严格分支确认财党杀破因，再核对应救应。`,
      };
      // This wording cannot apply if the chart has no wealth star at all.
      // Conversely, the scope of “透七煞” is unsettled, so retain a candidate
      // when wealth and sha are both present but either side is only hidden.
      if (!ctx.has('正财', '偏财') || !ctx.has('七杀')) return null;
      const exposedWealth = ctx.visibleByGod('正财', '偏财');
      const hiddenWealth = ctx.hiddenByGod('正财', '偏财');
      const exposedSha = ctx.visibleByGod('七杀');
      const hiddenSha = ctx.hiddenByGod('七杀');
      const wealthToKill = generationPairs(exposedWealth, exposedSha);
      const columnName = key => ({ year: '年干', month: '月干', hour: '时干' })[key] ?? key;
      const exposedSummary = exposedWealth.length
        ? `财透（${exposedWealth.map(item => `${columnName(item.key)}${item.tenGod}${item.stem}`).join('、')}）`
        : '财未透';
      const hiddenSummary = hiddenWealth.length
        ? `；另有财藏（${hiddenWealth.map(item => `${item.position}${ctx.facts.branches?.[item.key] ?? ''}藏${item.stem}${item.tenGod}`).join('、')}）`
        : '';
      const shaSummary = exposedSha.length
        ? `七杀透干（${exposedSha.map(item => `${({ year: '年干', month: '月干', hour: '时干' })[item.key] ?? item.key}七杀${item.stem}`).join('、')}）`
        : `七杀仅藏（${hiddenSha.map(item => `${item.position}${ctx.facts.branches?.[item.key] ?? ''}藏${item.stem}七杀`).join('、')}）`;
      return {
        candidate: true,
        ...(exposedWealth.length && exposedSha.length ? {
          failureCause: 'wealth_exposed_with_kill',
          affectedTargets: exposedSha.map(item => `stem:${item.key}`),
        } : {}),
        detail: `财格见${shaSummary}；${exposedSummary}${hiddenSummary}。财是否透、财是否党杀成忌、日主能否任财杀及救应是否有效，均未由此条单独确认。`,
        reason: '第10篇列“财透七煞，财格败也”，但当前资料尚未裁定其句法与适用边界；第10篇审计明确要求对读财格/七杀专篇，核财旺、财党杀、日主承载及救应。故只有财与七杀均有盘面事实时才保留透藏候选；透藏范围、财杀作用与承载及救应仍未核，不计入 hits.败，也不自动判格败。',
        openQuestions: ['“财透七煞”的具体句法与必要透干条件', '是否要求财旺或财实际党杀', '日主承载及制化救应如何影响此败因'],
        verifiedSubconditions: [
          { id: 'wealth-exposed', requirement: '财透干', status: exposedWealth.length ? 'present' : 'absent',
            evidence: exposedWealth.map(occurrenceName) },
          { id: 'kill-exposed', requirement: '七杀透干', status: exposedSha.length ? 'present' : 'absent',
            evidence: exposedSha.map(occurrenceName) },
          { id: 'wealth-generates-exposed-kill', requirement: '透财生透杀方向',
            status: wealthToKill.length ? 'present' : 'undetermined',
            evidence: wealthToKill.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'wealth-backs-kill-in-chart', requirement: '财实际党杀而破格', status: 'undetermined' },
          { id: 'body-bears-wealth-kill', requirement: '日主能否任财杀', status: 'undetermined' },
        ],
        resolvableBy: ['核对第10篇与第34篇相关条件及版本', '逐例复算财杀同见及救应命例'],
      };
    },
  },
  {
    id: 'ZQ34-06',
    kind: '败',
    patterns: ['正财格', '偏财格'],
    source: CLASSIC_SOURCE('论财', 34),
    text: '财用食生，透官身弱，则格坏矣。',
    test: ctx => {
      // 第34篇第6段紧承“财用食生”条。仅覆盖该路线的明确事实组合；
      // 旺衰 status 是程序口径，故只列破格候选，绝不计入 hits.败，且不得用状态值漏掉候选。
      if (!ctx.has('正财', '偏财') || !ctx.has('食神') || !ctx.sees('正官')) return null;
      return {
        candidate: true,
        detail: `财与食神事实俱见、正官透出；日主程序旺衰标签为${ctx.strength?.status ?? '未判'}，是否符合原文“身弱”尚未按本篇判据核定。`,
        reason: '第34篇原句“财用食生，透官身弱，则格坏矣”含有“身弱”条件。程序旺衰标签未经本篇例证校准，不能据此确认或排除候选；这里只保留待核破格路线，不计入 hits.败，也不外推到其他财格路线。',
        verifiedSubconditions: [
          { id: 'wealth-present', requirement: '财用', status: 'present', evidence: ['正财', '偏财'].filter(name => ctx.has(name)) },
          { id: 'food-present', requirement: '食生', status: 'present' },
          { id: 'officer-exposed', requirement: '透官', status: 'present' },
          { id: 'body-weak', requirement: '身弱', status: 'undetermined', strengthStatus: ctx.strength?.status ?? 'missing', ruleNature: 'program_heuristic', classicalCutoff: null },
        ],
        resolvableBy: ['核财用食生路线是否成立', '按本篇例证复核身弱判据'],
      };
    },
  },
  {
    id: 'bai-yin-qing-cai',
    kind: '败',
    patterns: ['正印格', '偏印格'],
    ruleNature: 'program_heuristic',
    text: '印轻逢财，印格败也。',
    test: ctx => {
      if (!ctx.has('正印', '偏印') || !ctx.has('正财', '偏财')) return null;
      const sealWeight = ctx.weightOf('正印') + ctx.weightOf('偏印');
      const exposedWealth = ctx.visibleByGod('正财', '偏财');
      const wealthControlsSeal = ctx.visibleControlPairs(['正财', '偏财'], ['正印', '偏印']);
      return {
        candidate: true,
        ...(exposedWealth.length ? { failureCause: 'exposed_wealth_harms_seal',
          affectedTargets: exposedWealth.map(item => `stem:${item.key}`) } : {}),
        detail: `盘面事实：${ctx.describeGods('正印', '偏印', '正财', '偏财')}。是否符合原文“印轻”未定。`,
        reason: '原文要求“印轻逢财”。程序权重尺度未经古籍标定，不能据此认定印轻或因权重较高而删除候选；不计入格败。',
        verifiedSubconditions: [
          { id: 'seal-present', requirement: '见印', status: 'present', evidence: ['正印', '偏印'].filter(name => ctx.has(name)) },
          { id: 'wealth-present', requirement: '逢财', status: 'present', evidence: ['正财', '偏财'].filter(name => ctx.has(name)) },
          { id: 'wealth-controls-exposed-seal', requirement: '透财克透印方向',
            status: wealthControlsSeal.length ? 'present' : 'undetermined',
            evidence: wealthControlsSeal.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'seal-lightness', requirement: '印轻', status: 'undetermined', programWeight: sealWeight, legacyProgramThreshold: 1.5, ruleNature: 'program_heuristic', classicalCutoff: null },
        ],
      };
    },
  },
  {
    id: 'bai-yin-zhong-tou-sha',
    kind: '败',
    patterns: ['正印格', '偏印格'],
    ruleNature: 'program_heuristic',
    text: '身强印重而透煞，印格败也。',
    test: ctx => {
      if (!ctx.has('正印', '偏印') || !ctx.sees('七杀')) return null;
      const sealWeight = ctx.weightOf('正印') + ctx.weightOf('偏印');
      return {
        candidate: true,
        detail: `盘面事实：${ctx.describeGods('正印', '偏印', '七杀')}；旺衰模块标记日主${ctx.strength?.status ?? '未判'}。原文“身强印重”未按本篇标准核定。`,
        reason: '原文要求“身强印重而透煞”。程序旺衰与2.50权重阈值未经本篇命例校准，只保留核查候选，不据此确认或排除格败。',
        verifiedSubconditions: [
          { id: 'seal-present', requirement: '见印', status: 'present', evidence: ['正印', '偏印'].filter(name => ctx.has(name)) },
          { id: 'sha-exposed', requirement: '透煞', status: 'present' },
          { id: 'body-strong-seal-heavy', requirement: '身强印重', status: 'undetermined', strengthStatus: ctx.strength?.status ?? 'missing', programWeight: sealWeight, legacyProgramThreshold: 2.5, ruleNature: 'program_heuristic', classicalCutoff: null },
        ],
      };
    },
  },
  {
    id: 'bai-shi-xiao',
    kind: '败',
    patterns: ['食神格'],
    text: '食神逢枭，食神格败也。',
    test: ctx => {
      if (ctx.sees('偏印')) {
        const visibleFood = ctx.visibleByGod('食神');
        const hiddenFood = ctx.hiddenByGod('食神');
        const directPairs = ctx.visibleControlPairs(['偏印'], ['食神']);
        return {
        candidate: true,
        failureCause: 'exposed_xiao_threatens_food',
        affectedTargets: ctx.visibleByGod('偏印').map(item => `stem:${item.key}`),
        detail: `食神逢透枭（偏印）；${directPairs.length
          ? `可见枭克食方向：${directPairs.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`).join('、')}`
          : `食神${hiddenFood.length ? '仅藏支' : '未核到透干'}，透枭与食神的直接作用位置未证`}；枭是否实际夺食仍待核。`,
        verifiedSubconditions: [
          { id: 'xiao-exposed', requirement: '偏印透干', status: 'present',
            evidence: ctx.visibleByGod('偏印').map(occurrenceName) },
          { id: 'food-location', requirement: '食神透藏位置',
            status: visibleFood.length || hiddenFood.length ? 'present' : 'undetermined',
            evidence: [...visibleFood, ...hiddenFood].map(occurrenceName) },
          { id: 'xiao-controls-exposed-food', requirement: '透枭克透食的五行方向',
            status: directPairs.length ? 'present' : 'undetermined',
            evidence: directPairs.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'food-injured', requirement: '枭实际夺食', status: 'undetermined' },
        ],
      };
      }
      const hiddenXiao = ctx.hiddenByGod('偏印');
      if (!hiddenXiao.length) return null;
      const locations = hiddenXiao.map(item => `${item.position}${ctx.facts.branches?.[item.key] ?? ''}藏${item.stem}偏印`).join('、');
      return {
        candidate: true,
        detail: `仅见藏枭：${locations}；原文“食神逢枭”未明言透藏范围。`,
        reason: '藏支偏印不能直接等同透枭夺食；须结合食神所在位置、强弱及实际制化核对。本条仅列透藏口径待核候选，不判格败。',
        openQuestions: ['“食神逢枭”是否包括仅藏支的偏印', '藏枭与食神是否构成实际克制及作用距离'],
        resolvableBy: ['jiu-shi-feng-xiao'],
      };
    },
  },
  {
    id: 'bai-shi-sheng-cai-lu-sha',
    kind: '败',
    patterns: ['食神格'],
    text: '或生财露煞，食神格败也。',
    sourceReferences: [{ ...CLASSIC_SOURCE('论四吉神能破格', 19),
      ruleId: 'ZQ19-A02', textLayer: '电子录文候选，原著与注文未校定',
      quote: '如食神带煞，透财为害，财能破格也。' }],
    test: ctx => {
      if (!ctx.sees('正财', '偏财') || !ctx.sees('七杀')) return null;
      if (!ctx.has('食神')) return null;
      if (!ctx.sees('食神')) {
        const hiddenFood = ctx.hiddenByGod('食神');
        const locations = hiddenFood.map(item => `${item.position}${ctx.facts.branches?.[item.key] ?? ''}藏${item.stem}食神`).join('、');
        return {
          candidate: true,
          detail: `财与七杀透出，但食神仅藏支（${locations || '位置待核'}），尚不能据此认定“生财露煞”。`,
          reason: '原文包含食神生财的作用前提；食神仅藏支时，不能用财与七杀透出替代食神生财已发生的证据。仅列路线待核，不计格败。',
          openQuestions: ['食神是否实际生财', '财是否进一步党杀', '此处“生财”对食神透藏的要求'],
        };
      }
      const wealth = ctx.positionsOf('正财', '偏财');
      const food = ctx.positionsOf('食神');
      const sha = ctx.positionsOf('七杀');
      if (wealth.length === 1 && food.length === 1 && sha.length === 1
        && wealth[0] < food[0] && food[0] < sha[0]) return {
          rejected: true,
          detail: `财在干位${wealth[0]}、食神在${food[0]}、七杀在${sha[0]}；符合第38篇“财先、食间、杀后”的次序例外，不能直接套用本条“生财露煞”破格。`,
          verifiedSubconditions: [
            { id: 'wealth-food-kill-exposed', requirement: '财食杀各透一位', status: 'present',
              positions: { wealth: wealth[0], food: food[0], kill: sha[0] } },
            { id: 'exception-order', requirement: '不存在财先食间杀后的例外次序', status: 'absent',
              sourceRuleId: 'cheng-shi-cai-xian-sha-hou' },
            { id: 'actual-separation', requirement: '食神实际间隔财杀并阻止财党杀', status: 'undetermined' },
          ],
        };
      if (wealth.length > 1 || food.length > 1 || sha.length > 1) {
        return {
          candidate: true,
          detail: '食神生财与财透七杀并见，且有重复透干，现有单例不足以断定次序例外。',
          reason: '先后条件遇重复干头时需逐项复核，不按任一首次命中位置直接断为破格。',
        };
      }
      const foodToWealth = generationPairs(ctx.visibleByGod('食神'),
        ctx.visibleByGod('正财', '偏财'));
      const wealthToKill = generationPairs(ctx.visibleByGod('正财', '偏财'),
        ctx.visibleByGod('七杀'));
      return {
        candidate: true,
        detail: `食神、财、七杀均透；${foodToWealth.length ? '食神生财方向可见' : '食神生财方向未证'}；${wealthToKill.length ? '财生七杀方向可见' : '财生七杀方向未证'}。生财与党杀的实际作用及先后例外仍待核。`,
        reason: '第10篇“生财露煞”须有同一财星承接食神且滋七杀；十神共见及干位先后只能提供方向线索，不能直接证明破格。',
        verifiedSubconditions: [
          { id: 'food-generates-exposed-wealth', requirement: '食神生透财方向',
            status: foodToWealth.length ? 'present' : 'undetermined',
            evidence: foodToWealth.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'same-wealth-generates-kill', requirement: '承食之财再生透杀方向',
            status: foodToWealth.some(({ target }) => wealthToKill.some(({ source }) =>
              source.key === target.key && source.stem === target.stem)) ? 'present' : 'undetermined',
            evidence: wealthToKill.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'wealth-backs-kill-and-breaks-food', requirement: '财实际党杀并破食神格', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'bai-sha-cai-wu-zhi',
    kind: '败',
    patterns: ['七杀格'],
    text: '七煞逢财无制，七煞格败也。',
    test: ctx => {
      if (!ctx.has('七杀') || !ctx.has('正财', '偏财')) return null;
      const describe = names => {
        const visible = ctx.visibleByGod(...names).map(item => `${item.key}干透${item.stem}${item.tenGod}`);
        const hidden = ctx.hiddenByGod(...names).map(item => `${item.position}${ctx.facts.branches?.[item.key] ?? ''}藏${item.stem}${item.tenGod}`);
        return [...visible, ...hidden];
      };
      const wealth = describe(['正财', '偏财']);
      const sha = describe(['七杀']);
      const controls = [
        ...describe(['食神', '伤官']),
        ...describe(['正印', '偏印']),
      ];
      const wealthToKill = generationPairs(occurrencesByGod(ctx, '正财', '偏财'),
        occurrencesByGod(ctx, '七杀'));
      const foodControlsKill = ctx.visibleControlPairs(['食神', '伤官'], ['七杀']);
      const killCombinations = ctx.combinationsForGods('七杀');
      return {
        candidate: true,
        detail: `盘中有七杀（${sha.join('、')}）与财（${wealth.join('、')}）；${controls.length
          ? `另见食伤/印（${controls.join('、')}），但是否有效制杀、印化或反而护杀未核`
          : '未见食伤或印的制化线索'}；七杀是否另有合制亦待查。`,
        reason: '原文“无制”不能简化成“全无食伤”，也不能因见食伤、印或合便断为已制。透藏范围、作用对象与制化结果未核，故只列“财杀同见、制化待核”候选，不计格败。',
        openQuestions: ['“逢财”是否限透干', '食伤是否实际制杀及轻重是否得宜', '印是否化杀或护杀', '是否存在合杀等其它制化'],
        verifiedSubconditions: [
          { id: 'wealth-and-kill-present', requirement: '财杀同见', status: 'present', evidence: [...wealth, ...sha] },
          { id: 'wealth-generates-kill', requirement: '财生杀方向',
            status: wealthToKill.length ? 'present' : 'undetermined',
            evidence: wealthToKill.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'visible-food-controls-kill', requirement: '透食伤克透杀方向',
            status: foodControlsKill.length ? 'present' : 'absent',
            evidence: foodControlsKill.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'kill-combination', requirement: '透杀参与五合',
            status: killCombinations.length ? 'present' : 'absent',
            evidence: killCombinations.map(hit => `${hit.position}${hit.stem}合${hit.with}（${hit.columns}）`) },
          { id: 'kill-actually-uncontrolled', requirement: '七杀确实无有效制化', status: 'undetermined' },
        ],
        resolvableBy: ['jiu-sha-shi-zhi-yin-hu'],
      };
    },
  },
  {
    id: 'bai-shang-jian-guan',
    kind: '败',
    patterns: ['伤官格'],
    text: '伤官非金水而见官，伤官格败也。',
    test: ctx => {
      if (!ctx.sees('正官') || !ctx.sees('伤官')) return null;
      const directPairs = ctx.visibleControlPairs(['伤官'], ['正官']);
      if (!directPairs.length) return null;
      // 本条的例外限定为金日主、冬令水伤官的“金水伤官”；水日主之伤官为木，
      // 不能仅因日主五行属水就套用金水伤官例外。冬令按亥子丑月识别。
      const metalWaterWinter = ctx.facts.dayElement === '金'
        && ['亥', '子', '丑'].includes(ctx.monthBranch);
      if (metalWaterWinter) return {
        rejected: true,
        detail: `${ctx.facts.dayStem}金日生${ctx.monthBranch}冬月，伤官与正官均透；本条“非金水而见官”的前提不满足，应转第42篇金水伤官用官专条核，不据本条判败。`,
        verifiedSubconditions: [
          { id: 'hurt-officer-exposed', requirement: '伤官、正官均透且有克向',
            status: 'present', evidence: directPairs.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'not-metal-water-exception', requirement: '不属金水伤官例外',
            status: 'absent', evidence: [`${ctx.facts.dayStem}日${ctx.monthBranch}月`] },
        ],
      };
      return {
        verifiedCondition: true,
        verifiedSubconditions: [
          { id: 'not-metal-water-exception', requirement: '不属金水伤官例外', status: 'present',
            evidence: [`${ctx.facts.dayStem}日${ctx.monthBranch}月`] },
          { id: 'hurting-controls-officer', requirement: '透伤官克透正官', status: 'present',
            evidence: directPairs.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
        ],
        detail: `非金水伤官例外范围（日主五行${ctx.facts.dayElement ?? '未定'}、生于${ctx.monthBranch ?? '未定'}月）；伤官与正官均透，且盘面有${ctx.visibleByGod('伤官').map(item => item.stem).join('、')}克${ctx.visibleByGod('正官').map(item => item.stem).join('、')}的直接天干关系，满足第15篇所限“非金水而见官”败格条件。`,
      };
    },
  },
  {
    id: 'bai-shang-sheng-cai-dai-sha',
    kind: '败',
    patterns: ['伤官格'],
    text: '或生财而带煞，伤官格败也。',
    test: ctx => {
      if (!ctx.has('伤官') || !ctx.sees('正财', '偏财') || !ctx.sees('七杀')) return null;
      const hurtToWealth = generationPairs(occurrencesByGod(ctx, '伤官'),
        ctx.visibleByGod('正财', '偏财'));
      const wealthToKill = generationPairs(ctx.visibleByGod('正财', '偏财'),
        ctx.visibleByGod('七杀'));
      const sameWealth = hurtToWealth.flatMap(({ source, target }) => wealthToKill
        .filter(pair => pair.source.key === target.key && pair.source.stem === target.stem)
        .map(pair => ({ hurt: source, wealth: target, kill: pair.target })));
      return {
        candidate: true,
        failureCause: 'hurt_generates_wealth_supporting_kill',
        affectedTargets: [...new Set(sameWealth.map(item => `stem:${item.kill.key}`))],
        detail: `伤官、财、七杀并见；${sameWealth.length ? `同一透财承接伤官生向并生透杀（${sameWealth.map(item => `${occurrenceName(item.hurt)}生${occurrenceName(item.wealth)}生${occurrenceName(item.kill)}`).join('、')}）` : '尚未核到同一透财连接伤官与七杀'}；财是否实际党杀破格待核。`,
        verifiedSubconditions: [
          { id: 'hurt-generates-wealth', requirement: '伤官生透财方向',
            status: hurtToWealth.length ? 'present' : 'undetermined',
            evidence: hurtToWealth.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'same-wealth-generates-kill', requirement: '同一财再生透杀方向',
            status: sameWealth.length ? 'present' : 'undetermined',
            evidence: sameWealth.map(item => `${occurrenceName(item.wealth)}生${occurrenceName(item.kill)}`) },
          { id: 'kill-actually-harms-pattern', requirement: '财党杀并破伤官格实际成立', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'bai-shang-pei-yin-qing',
    kind: '败',
    patterns: ['伤官格'],
    ruleNature: 'program_heuristic',
    text: '或佩印而伤轻身旺，伤官格败也。',
    test: ctx => {
      // “佩印” is a relationship route, not merely a hidden seal somewhere
      // in the chart. Keep this entry consistent with resolvePatternCandidate
      // and the rank module: require both the seal and hurting officer exposed
      // before checking the unresolved “light hurting, strong body” clause.
      if (!ctx.sees('正印', '偏印') || !ctx.sees('伤官')) return null;
      const hurtingWeight = ctx.weightOf('伤官');
      const exposedSeals = ctx.visibleByGod('正印', '偏印');
      const exposedHurting = ctx.visibleByGod('伤官');
      return {
        candidate: true,
        detail: `透印（${exposedSeals.map(item => `${item.position}${item.stem}${item.tenGod}`).join('、')}）与透伤官（${exposedHurting.map(item => `${item.position}${item.stem}`).join('、')}）并见，构成“佩印”关系入口；${ctx.describeGods('正印', '偏印', '伤官')}；旺衰模块标记日主${ctx.strength?.status ?? '未判'}。“伤轻身旺”未按古法核定。`,
        reason: '先确认“佩印”路线（印与伤官同透），再核“伤轻身旺”；程序伤官权重与旺衰标签未经古籍标定，只能列候选，不作格败定论。单有藏印不触发此条。',
        verifiedSubconditions: [
          { id: 'seal-present', requirement: '佩印', status: 'present', evidence: exposedSeals.map(item => ({ stem: item.stem, tenGod: item.tenGod, position: item.position })) },
          { id: 'hurting-present', requirement: '见伤官', status: 'present', evidence: exposedHurting.map(item => ({ stem: item.stem, position: item.position })) },
          { id: 'hurting-light-body-strong', requirement: '伤轻身旺', status: 'undetermined', hurtingWeight, legacyProgramThreshold: 1, strengthStatus: ctx.strength?.status ?? 'missing', ruleNature: 'program_heuristic', classicalCutoff: null },
        ],
      };
    },
  },
  {
    id: 'bai-ren-wu-guan-sha',
    kind: '败',
    patterns: ['阳刃格'],
    text: '阳刃无官煞，刃格败也。',
    test: ctx => {
      if (ctx.sees('正官', '七杀')) return null;
      if (bladeUsesOutputToFeedWealth(ctx)) return { rejected: true,
        detail: '盘面符合第44篇明列的有根食伤转刃生财路线，已另取财；官杀未透不能单独否定这条专路。' };
      const hiddenControl = ctx.hiddenByGod('正官', '七杀');
      if (!hiddenControl.length) return {
        detail: '全盘未见官杀透干或藏支；原文“阳刃无官煞”直读事实成立',
        absenceRequirements: ['正官', '七杀'],
        verifiedSubconditions: [
          { id: 'officer-kill-absent', requirement: '原局透干及藏支均无官杀', status: 'present', evidence: { visible: [], hidden: [] } },
          { id: 'blade-uncontrolled', requirement: '阳刃实际无制', status: 'undetermined' },
        ],
      };
      return {
        candidate: true,
        detail: `未见官杀透干，但支中藏有${hiddenControl.map(item => `${item.position}${ctx.facts.branches?.[item.key] ?? ''}藏${item.stem}${item.tenGod}`).join('、')}；“无官煞”是否指不透，或包括藏干/有效制刃，原文口径待核。`,
        reason: '阳刃无官煞的败条未明示透藏范围；只见藏官杀时不能把藏干直接等同有效制刃，也不能当成全无官杀定论。',
        openQuestions: ['“无官煞”是否包含藏干', '藏官杀是否构成有效制刃'],
        verifiedSubconditions: [
          { id: 'officer-kill-unexposed', requirement: '官杀未透', status: 'present', evidence: [] },
          { id: 'officer-kill-hidden', requirement: '支中藏官杀', status: 'present', evidence: hiddenControl.map(item => ({ stem: item.stem, tenGod: item.tenGod, position: item.position })) },
          { id: 'blade-uncontrolled', requirement: '藏官杀是否制刃', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'bai-lu-wu-cai-guan',
    kind: '败',
    requiredMonthMode: 'lu-jie',
    patterns: ['建禄格', '月劫格'],
    text: '建禄月劫，无财官，透煞印，建禄月劫之格败也。',
    test: ctx => {
      const visibleKill = ctx.visibleByGod('七杀');
      const visibleSeal = ctx.visibleByGod('正印', '偏印');
      if (!visibleKill.length || !visibleSeal.length) return null;
      const visibleWealth = ctx.visibleByGod('正财', '偏财');
      const hiddenWealth = ctx.hiddenByGod('正财', '偏财');
      const visibleOfficer = ctx.visibleByGod('正官');
      const hiddenOfficer = ctx.hiddenByGod('正官');
      if (visibleWealth.length || visibleOfficer.length) return null;
      if (hiddenFactsIntegrity(ctx.facts).complete && !hiddenWealth.length && !hiddenOfficer.length
        && !ctx.has('食神', '伤官')) return {
        verifiedCondition: true,
        evidenceScope: 'classical_lu_jie_strict_failure',
        absenceRequirements: ['正财', '偏财', '正官', '食神', '伤官'],
        detail: '建禄月劫见透煞印，四柱透藏均无财官、食伤，符合“无财官，透煞印”的严格破格结构，另取财官或食伤的分路在本盘没有入口。',
        verifiedSubconditions: [
          { id: 'kill-exposed', requirement: '七杀透干', status: 'present', evidence: visibleKill.map(occurrenceName) },
          { id: 'seal-exposed', requirement: '印透干', status: 'present', evidence: visibleSeal.map(occurrenceName) },
          { id: 'no-wealth-officer-or-output', requirement: '透藏均无财官食伤', status: 'present' },
        ],
      };
      return {
        candidate: true,
        absenceRequirements: ['正财', '偏财', '正官'],
        absenceScope: 'exposed',
        detail: `建禄/月劫格见透七杀与透印（${ctx.visibleByGod('正印', '偏印').map(item => `${item.position}${item.tenGod}${item.stem}`).join('、')}）；未见财星或正官透干${hiddenWealth.length ? `，但财藏${hiddenWealth.map(item => `${item.position}${ctx.facts.branches?.[item.key] ?? ''}藏${item.stem}${item.tenGod}`).join('、')}` : ''}${hiddenOfficer.length ? `，但正官藏${hiddenOfficer.map(item => `${item.position}${ctx.facts.branches?.[item.key] ?? ''}藏${item.stem}`).join('、')}` : ''}。原文“无财官”与“透煞印”的句读、透藏范围待核。`,
        reason: '“无财官，透煞印”存在并列范围及藏干口径问题；程序虽可列出透杀、透印、财官事实，但在原文句读未裁定前不据任意一种解析直接计为格败。',
        openQuestions: ['“财官”是否包含藏干及官杀的范围', '“透煞印”是否要求七杀与印同时透出', '该条是否针对有效制刃而非十神是否存在'],
        verifiedSubconditions: [
          { id: 'kill-exposed', requirement: '七杀透干', status: 'present', evidence: visibleKill.map(item => ({ stem: item.stem, position: item.position })) },
          { id: 'seal-exposed', requirement: '印星透干', status: 'present', evidence: visibleSeal.map(item => ({ stem: item.stem, tenGod: item.tenGod, position: item.position })) },
          { id: 'wealth-officer-unexposed', requirement: '财与正官未透', status: 'present', evidence: { wealth: visibleWealth, officer: visibleOfficer } },
          { id: 'wealth-officer-hidden-scope', requirement: '无财官是否包含藏干', status: hiddenWealth.length || hiddenOfficer.length ? 'undetermined' : 'present', evidence: { wealth: hiddenWealth.map(item => item.stem), officer: hiddenOfficer.map(item => item.stem) } },
          { id: 'blade-control-effect', requirement: '煞印对阳刃的实际作用', status: 'undetermined' },
        ],
      };
    },
  },

  // ── 带忌（成中有败）────────────────────────────────────
  {
    id: 'ji-guan-cai-shang',
    kind: '带忌',
    patterns: ['正官格'],
    text: '如正官逢财而又逢伤……是皆谓之带忌也。',
    test: ctx => {
      if (!ctx.has('正财', '偏财')) return null;
      const visibleHurting = ctx.visibleByGod('伤官');
      if (visibleHurting.length) {
        const wealthToOfficer = generationPairs(occurrencesByGod(ctx, '正财', '偏财'),
          occurrencesByGod(ctx, '正官'));
        const hurtControlsOfficer = ctx.visibleControlPairs(['伤官'], ['正官']);
        return {
          verifiedCondition: true,
          detail: `正官格盘中见财，且伤官透干（${visibleHurting.map(item => `${({ year: '年干', month: '月干', hour: '时干' })[item.key] ?? item.key}${item.stem}`).join('、')}），符合原文“正官逢财而又逢伤”的带忌结构；官星是否实际受损仍另核。`,
          verifiedSubconditions: [
            { id: 'wealth-generates-officer', requirement: '财生正官方向',
              status: wealthToOfficer.length ? 'present' : 'undetermined',
              evidence: wealthToOfficer.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
            { id: 'hurt-controls-officer', requirement: '透伤官克透正官方向',
              status: hurtControlsOfficer.length ? 'present' : 'undetermined',
              evidence: hurtControlsOfficer.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
            { id: 'officer-damaged', requirement: '正官实际受损并改变格局', status: 'undetermined' },
          ],
        };
      }
      const hiddenHurting = ctx.hiddenByGod('伤官');
      return hiddenHurting.length ? {
        candidate: true,
        detail: `正官格盘中见财，伤官仅藏于${hiddenHurting.map(item => `${item.position}${ctx.facts.branches?.[item.key] ?? ''}藏${item.stem}`).join('、')}；“逢伤”是否以藏干成立及其是否实际损官待核。`,
        reason: '伤官透出可作为明确带忌结构记录；伤官仅藏时，原文透藏范围与损官作用尚未判定，故只列候选。',
      } : null;
    },
  },
  {
    id: 'ji-guan-he',
    kind: '带忌',
    patterns: ['正官格'],
    text: '透官而又逢合……是皆谓之带忌也。',
    test: ctx => {
      const hits = ctx.combinationsForGods('正官');
      return hits.length > 0
        ? {
          verifiedCondition: true,
          detail: `正官透干且参与天干五合（${hits.map(hit => `${hit.position}正官${hit.stem}与${hit.with}（${hit.columns}）`).join('；')}），符合原文“透官而又逢合”的盘面结构；合是否绊住官星、是否实际损格仍须结合全局判断。`,
          verifiedSubconditions: [
            { id: 'officer-combined', requirement: '透官参与天干五合', status: 'present', evidence: hits.map(hit => ({ stem: hit.stem, with: hit.with, columns: hit.columns })) },
            { id: 'officer-bound-effect', requirement: '合去或绊官而损及格神', status: 'undetermined' },
          ],
        }
        : null;
    },
  },
  {
    id: 'ji-cai-wang-sheng-guan-feng-shang-he',
    kind: '带忌',
    patterns: ['正财格', '偏财格'],
    text: '财旺生官而又逢伤逢合……是皆谓之带忌也。',
    test: ctx => {
      const wealth = ctx.visibleByGod('正财', '偏财');
      const hiddenWealth = ctx.hiddenByGod('正财', '偏财');
      const officer = ctx.visibleByGod('正官');
      const hiddenOfficer = ctx.hiddenByGod('正官');
      const hurting = ctx.visibleByGod('伤官');
      const hiddenHurting = ctx.hiddenByGod('伤官');
      if (!wealth.length && !hiddenWealth.length) return null;
      if (!officer.length && !hiddenOfficer.length) return null;
      const combinedWealth = ctx.combinationsForGods('正财', '偏财');
      const combinedOfficer = ctx.combinationsForGods('正官');
      if (!hurting.length && !combinedWealth.length && !combinedOfficer.length) return null;
      const wealthToOfficer = generationPairs(occurrencesByGod(ctx, '正财', '偏财'),
        occurrencesByGod(ctx, '正官'));
      const hurtControlsOfficer = ctx.visibleControlPairs(['伤官'], ['正官']);
      const mainWealth = ctx.facts.monthHidden?.[0];
      if (hiddenFactsIntegrity(ctx.facts).complete && mainWealth && ['正财', '偏财'].includes(mainWealth.tenGod)
        && stableRootKeys(ctx, mainWealth.stem).includes('month') && officer.length === 1
        && stableRootKeys(ctx, officer[0].stem, true).length && stemGeneratesStem(mainWealth, officer[0])
        && hurtControlsOfficer.some(({ from, to }) => to.key === officer[0].key
          && exposedUnbound(ctx, from) && stableRootKeys(ctx, from.stem, true).length)) return {
        verifiedCondition: true, evidenceScope: 'project_wealth_officer_hurting_caution',
        detail: '月令稳定财星生有根透官，而有根明透伤官克到同一官星，核实为这一路的带忌。官是否实际被去与救应仍须另判。',
        verifiedSubconditions: [{ id: 'same-officer-threatened', requirement: '受财所生的同一透官遇伤', status: 'present',
          evidence: hurtControlsOfficer.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) }],
      };
      return {
        candidate: true,
        detail: `财格中有财星${wealth.length ? `透于${wealth.map(item => `${item.position}${item.stem}${item.tenGod}`).join('、')}` : `仅藏于${hiddenWealth.map(item => `${item.position}${item.stem}${item.tenGod}`).join('、')}`}，官星${officer.length ? `透于${officer.map(item => `${item.position}${item.stem}`).join('、')}` : `仅藏于${hiddenOfficer.map(item => `${item.position}${item.stem}`).join('、')}`}；${hurting.length ? `另见透伤官${hurting.map(item => `${item.position}${item.stem}`).join('、')}` : ''}${combinedWealth.length ? `财星参与五合${combinedWealth.map(item => `${item.position}${item.stem}合${item.with}`).join('、')}` : ''}${combinedOfficer.length ? `正官参与五合${combinedOfficer.map(item => `${item.position}${item.stem}合${item.with}`).join('、')}` : ''}。尚未确认财是否旺、生官作用是否成立，也未判断伤/合是否实际损官。`,
        reason: '原句的“财旺生官”是前置作用链，不能由财与官共见代替；本条只登记可观察到的财、官及伤/合关系候选。',
        openQuestions: ['财是否达到原文“旺”的条件', '财是否实际生助正官', '此处“逢伤逢合”分别指向哪一星、是否要求透干', '伤官或五合是否实际损害官格主线'],
        verifiedSubconditions: [
          { id: 'wealth-generates-officer', requirement: '财生同盘正官方向',
            status: wealthToOfficer.length ? 'present' : 'undetermined',
            evidence: wealthToOfficer.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'wealth-prosperous', requirement: '财旺达到原文条件', status: 'undetermined' },
          { id: 'hurt-controls-officer', requirement: '透伤官克透正官方向',
            status: hurtControlsOfficer.length ? 'present' : 'undetermined',
            evidence: hurtControlsOfficer.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'wealth-or-officer-combined', requirement: '财或正官参与天干五合',
            status: combinedWealth.length || combinedOfficer.length ? 'present' : 'undetermined',
            evidence: [...combinedWealth, ...combinedOfficer].map(hit => `${hit.position}${hit.stem}与${hit.with}合（${hit.columns}）`) },
          { id: 'pattern-impaired', requirement: '伤或合实际破坏财旺生官主线', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'bai-cai-wang-sheng-guan-lu-shi',
    kind: '败',
    patterns: ['正财格', '偏财格'],
    text: '财旺生官，露食则杂，食能破格也。',
    source: CLASSIC_SOURCE('论四吉神能破格', 19),
    sourceReferences: [{ ...CLASSIC_SOURCE('论四吉神能破格', 19),
      ruleId: 'ZQ19-A05', textLayer: '电子录文候选，原著与注文未校定',
      quote: '财旺生官，露食则杂，食能破格也。' }],
    test: ctx => {
      const food = ctx.visibleByGod('食神');
      if (!food.length) return null;
      const wealth = occurrencesByGod(ctx, '正财', '偏财');
      const officers = occurrencesByGod(ctx, '正官');
      if (!wealth.length || !officers.length) return null;
      const wealthToOfficer = generationPairs(wealth, officers);
      const foodToWealth = generationPairs(food, wealth);
      return {
        candidate: true,
        detail: `财格见透食神（${food.map(occurrenceName).join('、')}）、财与正官；${wealthToOfficer.length ? '财生官方向可见' : '财生官方向未证'}。食神是否令原有财官主线变杂未核。`,
        reason: '第19篇先要求财旺生官，再判断露食是否使主线混杂；食、财、官共见只证明结构，不直接计格败。',
        verifiedSubconditions: [
          { id: 'food-exposed', requirement: '食神透干', status: 'present', evidence: food.map(occurrenceName) },
          { id: 'wealth-generates-officer', requirement: '财生正官方向',
            status: wealthToOfficer.length ? 'present' : 'undetermined',
            evidence: wealthToOfficer.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'food-generates-wealth', requirement: '食神生财方向',
            status: foodToWealth.length ? 'present' : 'undetermined',
            evidence: foodToWealth.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'wealth-prosperous', requirement: '财旺达到原文条件', status: 'undetermined' },
          { id: 'food-mixes-mainline', requirement: '露食使财官主线实际混杂', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'bai-chun-mu-huo-wang-jian-guan',
    kind: '败',
    ruleNature: 'program_heuristic',
    patterns: ['正官格', '七杀格', '正财格', '偏财格', '正印格', '偏印格', '食神格', '伤官格', '建禄格', '月劫格', '阳刃格'],
    text: '春木火旺，见官则忌，官能破格也。',
    source: CLASSIC_SOURCE('论四吉神能破格', 19),
    sourceReferences: [{ ...CLASSIC_SOURCE('论四吉神能破格', 19),
      ruleId: 'ZQ19-A03', textLayer: '电子录文候选，原著与注文未校定',
      quote: '春木火旺，见官则忌，官能破格也。' }],
    test: ctx => {
      const month = ctx.facts.branches?.month;
      if (!['寅', '卯', '辰'].includes(month)) return null;
      const officials = occurrencesByGod(ctx, '正官');
      if (!officials.length) return null;
      const fire = Object.entries(ctx.facts.stems ?? {}).filter(([, stem]) => STEM_ELEMENT[stem] === '火')
        .map(([position, stem]) => `${position}干${stem}`);
      const hiddenFire = Object.entries(ctx.facts.hidden ?? {}).flatMap(([position, items]) => items
        .filter(item => STEM_ELEMENT[item.stem] === '火')
        .map(item => `${position}支藏${item.stem}`));
      const fireBureaus = (ctx.facts.combinations ?? [])
        .filter(item => item.complete && item.element === '火');
      // A trace of hidden fire is far short of the source's “火旺”. Only an
      // exposed fire stem or a complete fire bureau warrants further review.
      if (!fire.length && !fireBureaus.length) return null;
      return {
        candidate: true,
        detail: `月支${month}属春令，正官见于${officials.map(occurrenceName).join('、')}；火的盘面线索为${[...fire, ...hiddenFire].join('、') || '未见透干或藏干'}。春木火旺与官实际破格均未判。`,
        reason: '原句同时限定春木、火旺与见官；未校定“木”的日主范围和火旺判据，不得把春月一见正官判为格败。',
        verifiedSubconditions: [
          { id: 'spring-month', requirement: '春令', status: 'present', evidence: [month] },
          { id: 'wood-context', requirement: '“春木”所指范围及木气条件', status: 'undetermined',
            evidence: [ctx.facts.dayStem] },
          { id: 'fire-present', requirement: '火透干或成局线索（程序候选入口）', status: 'present',
            ruleNature: 'program_heuristic', classicalCutoff: null,
            evidence: [...fire, ...fireBureaus.map(item => item.name), ...hiddenFire] },
          { id: 'fire-prosperous', requirement: '火旺达到原文条件', status: 'undetermined' },
          { id: 'officer-present', requirement: '见正官', status: 'present', evidence: officials.map(occurrenceName) },
          { id: 'officer-breaks-pattern', requirement: '官实际损害当前格局主线', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'ji-yin-tou-shi-you-cai',
    kind: '带忌',
    patterns: ['正印格', '偏印格'],
    text: '印透食以泄气，而又遇财露……是皆谓之带忌也。',
    test: ctx => {
      const seal = ctx.visibleByGod('正印', '偏印');
      const food = ctx.visibleByGod('食神');
      const wealth = ctx.visibleByGod('正财', '偏财');
      if (!seal.length || !food.length || !wealth.length) return null;
      const locate = items => items.map(item => `${({ year: '年干', month: '月干', hour: '时干' })[item.key] ?? item.key}${item.stem}${item.tenGod}`).join('、');
      return {
        candidate: true,
        detail: `印透（${locate(seal)}）、食神透（${locate(food)}）、财透（${locate(wealth)}），符合原句明示的透干结构；“食以泄气”作用是否实际成立、财是否因此构成带忌，仍未判断。`,
        reason: '盘面三类星透出仅证明结构共现；原句包含作用链，不能把三者同见直接断为损印或格败。',
        openQuestions: ['食神与印之间是否符合此处“泄气”的作用解释', '财星是否影响印格主线及其实际作用对象', '正偏印并见时本条应按何种门派取舍'],
        verifiedSubconditions: [
          { id: 'seal-exposed', requirement: '印透', status: 'present', evidence: seal.map(item => ({ stem: item.stem, position: item.position })) },
          { id: 'food-exposed', requirement: '食神透', status: 'present', evidence: food.map(item => ({ stem: item.stem, position: item.position })) },
          { id: 'wealth-exposed', requirement: '财透', status: 'present', evidence: wealth.map(item => ({ stem: item.stem, position: item.position })) },
          { id: 'food-drains-seal-effect', requirement: '食泄印气的实际作用', status: 'undetermined' },
          { id: 'wealth-harms-seal-effect', requirement: '财露对印格主线的实际作用', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'ji-sha-sheng-yin-you-tou-cai',
    kind: '带忌',
    patterns: ['正印格', '偏印格'],
    text: '透煞以生印，而又透财，以去印存煞……是皆谓之带忌也。',
    test: ctx => {
      const sha = ctx.visibleByGod('七杀');
      const wealth = ctx.visibleByGod('正财', '偏财');
      if (!sha.length || !wealth.length) return null;
      const seal = ctx.visibleByGod('正印', '偏印');
      const hiddenSeal = ctx.hiddenByGod('正印', '偏印');
      const label = { year: '年干', month: '月干', hour: '时干' };
      const visibleAt = items => items.map(item => `${label[item.key] ?? item.key}${item.stem}${item.tenGod}`).join('、');
      const killToSeal = generationPairs(sha, occurrencesByGod(ctx, '正印', '偏印'));
      const wealthToKill = generationPairs(wealth, sha);
      const wealthControlsSeal = ctx.visibleControlPairs(['正财', '偏财'], ['正印', '偏印']);
      return {
        candidate: true,
        detail: `印格中透七杀（${visibleAt(sha)}）、透财（${visibleAt(wealth)}）；印星${seal.length ? `透于${visibleAt(seal)}` : hiddenSeal.length ? `仅藏于${hiddenSeal.map(item => `${item.position}${ctx.facts.branches?.[item.key] ?? ''}藏${item.stem}${item.tenGod}`).join('、')}` : '事实未见或未核'}。原文所说七杀生印、财去印存杀及其是否构成带忌，尚未由透干共现证明。`,
        reason: '本条明言“透煞”“透财”，故两端必须实际透干；印星虽由印格主神门槛核实，仍需进一步确认七杀生印及财去印存杀的作用链，不把结构共现判作格败。',
        openQuestions: ['盘中印星的实际透藏位置及根气', '七杀是否实际生助印星', '财是否实际克损印星并存留七杀', '此作用链是否改变印格成败与高低'],
        verifiedSubconditions: [
          { id: 'kill-generates-seal', requirement: '透七杀生印方向',
            status: killToSeal.length ? 'present' : 'undetermined',
            evidence: killToSeal.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'wealth-generates-kill', requirement: '透财生透七杀方向',
            status: wealthToKill.length ? 'present' : 'undetermined',
            evidence: wealthToKill.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'wealth-controls-seal', requirement: '透财克透印方向',
            status: wealthControlsSeal.length ? 'present' : 'undetermined',
            evidence: wealthControlsSeal.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'seal-removed-kill-preserved', requirement: '财去印存杀并形成带忌', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'ji-shi-dai-sha-yin-you-cai',
    kind: '带忌',
    patterns: ['食神格'],
    text: '食神带煞印而又逢财……是皆谓之带忌也。',
    test: ctx => {
      if (!ctx.has('七杀') || !ctx.has('正印', '偏印') || !ctx.sees('正财', '偏财')) return null;
      const visible = (...gods) => ctx.visibleByGod(...gods)
        .map(item => `${({ year: '年干', month: '月干', hour: '时干' })[item.key] ?? item.key}${item.stem}${item.tenGod}`);
      const hidden = (...gods) => ctx.hiddenByGod(...gods)
        .map(item => `${item.position}${ctx.facts.branches?.[item.key] ?? ''}藏${item.stem}${item.tenGod}`);
      const wealthToKill = generationPairs(ctx.visibleByGod('正财', '偏财'),
        occurrencesByGod(ctx, '七杀'));
      return {
        detail: `食神格中，透财（${visible('正财', '偏财').join('、')}），并见七杀（${[...visible('七杀'), ...hidden('七杀')].join('、')}）与印（${[...visible('正印', '偏印'), ...hidden('正印', '偏印')].join('、')}），符合原文“食神带煞印而又逢财”的结构。财是否实际助煞并损及食神作用，另由全局成败关系核对。`,
        verifiedSubconditions: [
          { id: 'wealth-exposed', requirement: '食神格又逢透财', status: 'present',
            evidence: ctx.visibleByGod('正财', '偏财').map(occurrenceName) },
          { id: 'kill-and-seal-present', requirement: '七杀与印在盘中', status: 'present',
            evidence: [...occurrencesByGod(ctx, '七杀'), ...occurrencesByGod(ctx, '正印', '偏印')].map(occurrenceName) },
          { id: 'wealth-generates-kill', requirement: '透财生七杀方向',
            status: wealthToKill.length ? 'present' : 'undetermined',
            evidence: wealthToKill.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'food-pattern-impaired', requirement: '财助杀并损及食神主线', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'ji-sha-shi-zhi-you-yin',
    kind: '带忌',
    patterns: ['七杀格'],
    text: '七煞逢食制而又逢印……是皆谓之带忌也。',
    sourceReferences: [{ ...CLASSIC_SOURCE('论四吉神能破格', 19),
      ruleId: 'ZQ19-A04', textLayer: '电子录文候选，原著与注文未校定',
      quote: '煞逢食制，透印无功，印能破格也。' }],
    test: ctx => {
      if (!ctx.has('七杀') || !ctx.has('食神') || !ctx.sees('正印', '偏印')) return null;
      const foodControlsKill = [
        ...ctx.visibleControlPairs(['食神'], ['七杀']),
        ...controlDirectionPairs(ctx.visibleByGod('食神'),
          occurrencesByGod(ctx, '七杀').filter(item => item.layer === '藏干')),
      ];
      const sealControlsFood = ctx.visibleControlPairs(['正印', '偏印'], ['食神']);
      const sameFood = foodControlsKill.flatMap(foodKill => sealControlsFood
        .filter(sealFood => sealFood.to.key === foodKill.from.key
          && sealFood.to.stem === foodKill.from.stem)
        .map(sealFood => ({ foodKill, sealFood })));
      return {
        candidate: true,
        failureCause: 'seal_obstructs_food_control_of_kill',
        affectedTargets: [...new Set(sameFood.map(({ sealFood }) => `stem:${sealFood.from.key}`))],
        detail: `七杀格见食神与透印；${foodControlsKill.length ? `透食克七杀五行方向（藏杀只作跨层线索）：${foodControlsKill.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`).join('、')}` : '食神制这颗七杀的方向未证'}；${sameFood.length ? `同一食神又受印克：${sameFood.map(({ sealFood }) => `${occurrenceName(sealFood.from)}克${occurrenceName(sealFood.to)}`).join('、')}` : '透印是否克制同一食神未证'}；印是否因此护杀、构成带忌尚未核。`,
        reason: '原文“食制而又逢印”要求印影响制杀的食神；食、印、杀三神共现不足以证明作用链。',
        verifiedSubconditions: [
          { id: 'food-controls-kill', requirement: '食神克七杀方向',
            status: foodControlsKill.length ? 'present' : 'undetermined',
            evidence: foodControlsKill.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'seal-controls-same-food', requirement: '透印克同一制杀食神方向',
            status: sameFood.length ? 'present' : 'undetermined',
            evidence: sameFood.map(({ sealFood }) => `${occurrenceName(sealFood.from)}克${occurrenceName(sealFood.to)}`) },
          { id: 'seal-preserves-kill', requirement: '印碍食、护杀实际成立', status: 'undetermined' },
          { id: 'food-control-loses-effect', requirement: '第19篇所谓“透印无功”的作用结果', status: 'undetermined',
            sourceRuleId: 'ZQ19-A04' },
        ],
      };
    },
  },
  {
    id: 'ji-shang-sheng-cai-cai-he',
    kind: '带忌',
    patterns: ['伤官格'],
    text: '伤官生财而财又逢合……是皆谓之带忌也。',
    test: ctx => {
      const hits = ctx.combinationsForGods('正财', '偏财');
      const hurtToWealth = generationPairs(occurrencesByGod(ctx, '伤官'),
        ctx.visibleByGod('正财', '偏财'));
      const keyByPosition = { 年柱: 'year', 月柱: 'month', 日柱: 'day', 时柱: 'hour' };
      const sameWealth = hurtToWealth.filter(({ target }) => hits.some(hit =>
        hit.stem === target.stem && keyByPosition[hit.position] === target.key));
      return hits.length > 0
        ? {
          candidate: true,
          detail: `透出财星参与天干五合：${hits.map(hit => `${hit.position}${hit.tenGod}${hit.stem}与${hit.with}（${hit.columns}）`).join('；')}；${sameWealth.length ? `伤官生同一透财的方向可见（${sameWealth.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`).join('、')}）` : '尚未确认此财正是伤官所生之财'}；合财如何影响格局主线仍未核。`,
          reason: '原文前提是“伤官生财而财又逢合”；财星参与天干五合仅证明合的盘面关系，未证明伤官实际生发该财及其对成格主线的影响。只列带忌候选，不计入 hits.带忌。',
          openQuestions: ['伤官是否实际生发参与合的这颗财星', '合财对本格主线的实际影响'],
          verifiedSubconditions: [
            { id: 'wealth-combined', requirement: '透财参与天干五合', status: 'present',
              evidence: hits.map(hit => `${hit.position}${hit.stem}与${hit.with}合（${hit.columns}）`) },
            { id: 'hurt-generates-same-wealth', requirement: '伤官生参与合的同一透财方向',
              status: sameWealth.length ? 'present' : 'undetermined',
              evidence: sameWealth.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
            { id: 'wealth-combination-impairs-pattern', requirement: '合财实际损及伤官生财主线', status: 'undetermined' },
          ],
        }
        : null;
    },
  },
  {
    id: 'ji-pei-yin-yin-shang',
    kind: '带忌',
    patterns: ['伤官格'],
    text: '佩印而印又遭伤……是皆谓之带忌也。',
    test: ctx => {
      const hits = ctx.visibleControlPairs(['正财', '偏财'], ['正印', '偏印']);
      if (!hits.length) return null;
      return {
        candidate: true,
        detail: `伤官格透印受克方向候选：${hits.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`).join('、')}；此印是否为佩印相神、是否确受损并改变格局主线仍未核。`,
        reason: '“佩印而印又遭伤”先要确定伤官格确实以这颗印为相神，再判断同一印受损；透财克透印只是受克方向。',
        verifiedSubconditions: [
          { id: 'wealth-controls-seal', requirement: '透财克透印方向', status: 'present',
            evidence: hits.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'same-seal-is-pattern-assistant', requirement: '受克之印正是佩印相神', status: 'undetermined' },
          { id: 'seal-damaged-pattern-affected', requirement: '印受伤且影响伤官佩印主线', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'ji-tou-cai-feng-sha',
    kind: '带忌',
    patterns: ['正印格', '偏印格', '食神格'],
    text: '透财而逢煞，是皆谓之带忌也。',
    test: ctx => {
      const wealth = ctx.visibleByGod('正财', '偏财');
      const kill = ctx.visibleByGod('七杀');
      const hiddenKill = ctx.hiddenByGod('七杀');
      if (!wealth.length || (!kill.length && !hiddenKill.length)) return null;
      return {
        candidate: true,
        detail: `财透干；七杀${kill.length ? '透干' : '仅藏支中'}。财是否实际滋杀、是否因此损及本格主线尚未判定。`,
        reason: '原句的“透财”必须见天干；“逢煞”的透藏范围未明。即使财杀共透，也不能直接推出实际破格。',
        verifiedSubconditions: [
          { id: 'wealth-exposed', requirement: '财透', status: 'present', evidence: wealth.map(item => ({ stem: item.stem, position: item.position })) },
          { id: 'kill-present', requirement: '逢七杀', status: 'present', evidence: [...kill, ...hiddenKill].map(item => ({ stem: item.stem, position: item.position, scope: kill.includes(item) ? 'exposed' : 'hidden' })) },
          { id: 'kill-scope', requirement: '逢煞是否以藏杀成立', status: kill.length ? 'present' : 'undetermined' },
          { id: 'wealth-supports-kill-effect', requirement: '财实际滋杀并影响格局', status: 'undetermined' },
        ],
      };
    },
  },

  // ── 救应 ──────────────────────────────────────────────
  {
    id: 'jiu-cai-jie-shang-guan',
    kind: '救应',
    patterns: ['正财格', '偏财格'],
    resolvesFailureIds: ['bai-cai-qing-bi-zhong'],
    text: '财逢比劫，伤官可解，伤能成格也。',
    source: CLASSIC_SOURCE('论四凶神能成格', 20),
    sourceReferences: [{ ...CLASSIC_SOURCE('论四凶神能成格', 20),
      ruleId: 'ZQ20-A02', textLayer: '电子录文候选，原著与注文未校定',
      quote: '财逢比劫，伤官可解，伤能成格也。' }],
    test: ctx => {
      const wealth = occurrencesByGod(ctx, '正财', '偏财');
      const robbers = occurrencesByGod(ctx, '比肩', '劫财');
      const hurting = ctx.visibleByGod('伤官');
      if (!wealth.length || !robbers.length || !hurting.length) return null;
      const hurtToWealth = generationPairs(hurting, wealth);
      const exposedWealth = wealth.filter(item => item.layer === '透干');
      const threatenedTargets = exposedWealth.map(item => `stem:${item.key}`);
      return {
        candidate: true,
        rescueCause: 'wealth_threatened_by_robber',
        rescuedTargets: threatenedTargets,
        detail: `财格见比劫（${robbers.map(occurrenceName).join('、')}）、财（${wealth.map(occurrenceName).join('、')}）及透伤官（${hurting.map(occurrenceName).join('、')}）；${hurtToWealth.length ? '伤官生财方向可见' : '伤官生财方向未证'}。`,
        reason: '第20篇仅称“伤官可解”，伤官是否实际化劫存财、是否另伤官星，须核同一财星及作用次序；此处不计有效救应。',
        verifiedSubconditions: [
          { id: 'wealth-and-robber', requirement: '财逢比劫', status: 'present',
            evidence: [...wealth, ...robbers].map(occurrenceName) },
          { id: 'hurting-exposed', requirement: '伤官透干', status: 'present', evidence: hurting.map(occurrenceName) },
          { id: 'hurting-generates-wealth', requirement: '伤官生同盘财星方向',
            status: hurtToWealth.length ? 'present' : 'undetermined',
            evidence: hurtToWealth.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'same-wealth-saved', requirement: '伤官实际化解比劫对同一财星的损害', status: 'undetermined' },
          { id: 'officer-not-injured', requirement: '伤官不另损财格所用正官', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'jiu-cai-sha-yang-ren',
    kind: '救应',
    patterns: ['正财格', '偏财格'],
    resolvesFailureIds: ['bai-cai-tou-sha'],
    text: '财逢七煞，刃可解厄，刃能成格也。',
    source: CLASSIC_SOURCE('论四凶神能成格', 20),
    sourceReferences: [{ ...CLASSIC_SOURCE('论四凶神能成格', 20),
      ruleId: 'ZQ20-A04', textLayer: '电子录文候选，原著与注文未校定',
      quote: '财逢七煞，刃可解厄，刃能成格也。' }],
    test: ctx => {
      const wealth = occurrencesByGod(ctx, '正财', '偏财');
      const killing = occurrencesByGod(ctx, '七杀');
      const bladeBranch = YANG_REN_BRANCH[ctx.facts.dayStem];
      const bladePositions = Object.entries(ctx.facts.branches ?? {})
        .filter(([, branch]) => branch === bladeBranch).map(([position]) => position);
      if (!wealth.length || !killing.length || !bladePositions.length) return null;
      const wealthToKilling = generationPairs(wealth, killing);
      return {
        candidate: true,
        rescueCause: 'wealth_exposed_with_kill',
        rescuedTargets: killing.filter(item => item.layer === '透干').map(item => `stem:${item.key}`),
        detail: `财（${wealth.map(occurrenceName).join('、')}）与七杀（${killing.map(occurrenceName).join('、')}）同盘；${bladePositions.join('、')}支见${bladeBranch}刃。刃是否制杀并解财杀之厄未核。`,
        reason: '第20篇列刃可解厄；须证明这颗刃实际针对财所滋的同一七杀并有力，不能因见刃自动记为救应成立。',
        verifiedSubconditions: [
          { id: 'wealth-and-kill', requirement: '财与七杀同盘', status: 'present',
            evidence: [...wealth, ...killing].map(occurrenceName) },
          { id: 'blade-branch', requirement: '日主阳刃支入原局', status: 'present',
            evidence: bladePositions.map(position => `${position}支${bladeBranch}`) },
          { id: 'wealth-generates-kill', requirement: '财生同一七杀方向',
            status: wealthToKilling.length ? 'present' : 'undetermined',
            evidence: wealthToKilling.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'blade-controls-same-kill', requirement: '刃实际制伏财所滋的同一七杀', status: 'undetermined' },
          { id: 'rescue-effect', requirement: '财杀败因实际解除', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'jiu-guan-shang-yin',
    kind: '救应',
    patterns: ['正官格'],
    resolvesFailureIds: ['bai-guan-shang'],
    text: '如官逢伤而透印以解之。',
    // The source's 范太傅 example explicitly says 巳丑会金伤官；retain that
    // special branch route without treating any hidden 伤官 as damage to 官.
    test: ctx => {
      const hurtStem = STEMS.find(stem => tenGod(ctx.facts.dayStem, stem) === '伤官');
      const hurtElement = hurtStem ? STEM_ELEMENT[hurtStem] : null;
      const damagePairs = ctx.visibleControlPairs(['伤官'], ['正官']);
      const directStemDamage = damagePairs.length > 0;
      const branchGeneratedDamage = Boolean(hurtElement) && (ctx.facts.combinations ?? []).some(combo => {
        if (combo.element !== hurtElement) return false;
        if (combo.complete) return true;
        return combo.element === '金' && combo.present?.includes('巳') && combo.present?.includes('丑');
      });
      if (!(directStemDamage || branchGeneratedDamage) || !ctx.sees('正印', '偏印')) return null;
      const visibleSeals = ctx.visibleByGod('正印', '偏印');
      const sealHurtPairs = ctx.visibleControlPairs(['正印', '偏印'], ['伤官']);
      const linkedPairs = damagePairs.flatMap(damage => sealHurtPairs
        .filter(pair => pair.to.key === damage.from.key)
        .map(pair => ({ seal: pair.from, hurt: pair.to, officer: damage.to })));
      const sealRestrainsHurting = linkedPairs.length > 0;
      return {
        candidate: true,
        verifiedCondition: true,
        evidenceScope: 'verified_rescue_facts',
        rescueCause: directStemDamage ? 'stem_hurt_officer' : 'branch_generated_hurt_officer',
        rescuedTargets: directStemDamage
          ? [...new Set(damagePairs.map(({ to }) => `stem:${to.key}`))] : [],
        detail: `${directStemDamage ? `透干伤官与正官有直接克向（${damagePairs.map(pair => `${pair.from.position}${pair.from.stem}克${pair.to.position}${pair.to.stem}`).join('、')}）` : '支中会出伤官五行（含原文巳丑会金之例）'}，并见透印；${sealRestrainsHurting ? `透印与同一透伤官有天干相克方向（${linkedPairs.map(pair => `${pair.seal.position}${pair.seal.stem}克${pair.hurt.position}${pair.hurt.stem}，后者克${pair.officer.position}${pair.officer.stem}`).join('、')}）` : '印制该伤官的同柱位关系未证'}；是否实际解伤护官仍待核。`,
        reason: '原文要求印解官所逢之伤；须对应同一伤官及官星。天干相克方向只证明可作用，合绊、位置、力量和实际去留未判，不计有效救应。',
        verifiedSubconditions: [
          { id: 'officer-hurt', requirement: '官逢伤', status: directStemDamage ? 'present' : 'undetermined',
            evidence: directStemDamage ? damagePairs.map(pair => `${pair.from.position}${pair.from.stem}伤官克${pair.to.position}${pair.to.stem}正官`) : ['支会伤官五行'] },
          { id: 'seal-exposed', requirement: '印透干', status: 'present',
            evidence: visibleSeals.map(item => `${item.position}${item.stem}${item.tenGod}`) },
          { id: 'seal-restrains-same-hurt', requirement: '印制伤官',
            status: sealRestrainsHurting ? 'present' : 'undetermined',
            evidence: linkedPairs.map(pair => `${pair.seal.position}${pair.seal.stem}${pair.seal.tenGod}克${pair.hurt.position}${pair.hurt.stem}伤官`) },
          { id: 'rescue-effect', requirement: '解伤存官作用成立', status: 'undetermined',
            reason: '相克方向不能单独证明实际解伤及官星得存。' },
        ],
        openQuestions: ['透印是否合绊或受损', '印与伤官是否实际发生制化', '官星是否因印制伤而得存'],
        relatedSources: [CLASSIC_SOURCE('论正官', 32)],
      };
    },
  },
  {
    id: 'jiu-za-sha-he-sha',
    kind: '救应',
    patterns: ['正官格'],
    text: '杂煞而合煞以清之。',
    test: ctx => {
      const hits = ctx.combinationsForGods('七杀');
      return hits.length > 0 ? {
        candidate: true,
        detail: `透出七杀参与天干五合候选：${hits.map(hit => `${hit.position}七杀${hit.stem}与${hit.with}（${hit.columns}）`).join('；')}`,
        reason: '五合共现不能单独证明七杀已合去或官星已清；须核合化条件、位置与官杀去留。',
        verifiedSubconditions: [
          { id: 'officer-present', requirement: '正官格见官', status: ctx.has('正官') ? 'present' : 'undetermined',
            evidence: occurrencesByGod(ctx, '正官').map(occurrenceName) },
          { id: 'kill-exposed', requirement: '杂煞透干', status: 'present',
            evidence: ctx.visibleByGod('七杀').map(occurrenceName) },
          { id: 'kill-stem-combined', requirement: '七杀参与天干五合', status: 'present',
            evidence: hits.map(hit => `${hit.position}${hit.stem}合${hit.with}（${hit.columns}）`) },
          { id: 'kill-removed-officer-cleared', requirement: '合煞取清实际成立', status: 'undetermined' },
        ],
      } : null;
    },
  },
  {
    id: 'jiu-xingchong-huihe',
    kind: '救应',
    patterns: ['正官格', '正财格', '偏财格', '正印格', '偏印格', '食神格', '七杀格', '伤官格'],
    resolvesFailureIds: ['bai-guan-shang'],
    text: '刑冲而会合以解之。',
    test: ctx => {
      const clashes = ctx.damaged.filter(item => ['六冲', '相刑'].includes(item.type));
      return clashes.length > 0 && ctx.branchCombos.length > 0
        ? {
          candidate: true,
          rescueCause: 'month_branch_clash',
          rescuedTargets: ['branch:month'],
          detail: `月支见${clashes.map(item => `${item.type}（${item.columns}，${item.characters}）`).join('、')}；盘中另见${ctx.branchCombos.map(item => item.name).join('、')}候选`,
          reason: '尚未确认该会合是否作用于同一受损支、是否合化成局，以及是否实际解除本格破因。',
          verifiedSubconditions: [
            { id: 'month-branch-damaged', requirement: '月支刑冲受损', status: 'present',
              evidence: clashes.map(item => `${item.type}（${item.columns}，${item.characters}）`) },
            { id: 'month-branch-combination', requirement: '月支参与会合', status: 'present',
              evidence: ctx.branchCombos.map(item => item.name) },
            { id: 'same-damage-resolved', requirement: '会合针对同一破因并实际解除', status: 'undetermined' },
          ],
        } : null;
    },
  },
  {
    id: 'jiu-cai-feng-jie',
    kind: '救应',
    patterns: ['正财格', '偏财格'],
    resolvesFailureIds: ['bai-cai-qing-bi-zhong'],
    text: '财逢劫而透食以化之，生官以制之。',
    test: ctx => {
      if (!ctx.has('劫财') || !ctx.has('正财', '偏财')) return null;
      const routes = [];
      const wealth = occurrencesByGod(ctx, '正财', '偏财');
      const visibleFood = ctx.visibleByGod('食神');
      if (visibleFood.length) {
        const foodToWealth = generationPairs(visibleFood, wealth);
        const robber = ctx.visibleByGod('劫财');
        const money = ctx.visibleByGod('正财', '偏财');
        const food = visibleFood[0];
        const linked = robber.length === 1 && money.length === 1 && visibleFood.length === 1
          && food.key === 'month' && ctx.damaged.length === 0 && ctx.brokenOnly.length === 0
          && !ctx.relations.some(item => item.type === '天干五合')
          && stemGeneratesStem(robber[0], food) && stemGeneratesStem(food, money[0])
          && [food, money[0]].every(star => sameElementRootEvidence(ctx.facts, star.stem)?.roots
            .some(root => root.match === 'same_stem'));
        routes.push({
          candidate: true,
          text: '财逢劫而透食以化之',
          rescueCause: 'wealth_threatened_by_robber',
          rescuedTargets: [...new Set(foodToWealth
            .filter(({ target }) => target.layer === '透干')
            .map(({ target }) => `stem:${target.key}`))],
          ...(linked ? { sourceDecision: {
            status: 'rescued',
            cause: `${occurrenceName(robber[0])}威胁${occurrenceName(money[0])}`,
            action: `${occurrenceName(robber[0])}生月干${food.stem}，再生${occurrenceName(money[0])}，食与财各有同干根`,
            scope: '按月干食神居中、无合且食财有根的项目口径确认这一条化劫生财作用；财是否轻、劫是否重和其他破因仍另判。',
          } } : {}),
          detail: `财格见劫财与透食神（${visibleFood.map(occurrenceName).join('、')}）；对应“透食以化劫”路线，${foodToWealth.length ? `见食神生财方向（${foodToWealth.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`).join('、')}）` : '尚未核出食神生财方向'}；食神是否实际化劫救财未核。`,
          verifiedSubconditions: [
            { id: 'robber-present', requirement: '财逢劫', status: 'present', evidence: occurrencesByGod(ctx, '劫财').map(occurrenceName) },
            { id: 'food-exposed', requirement: '透食神', status: 'present', evidence: visibleFood.map(occurrenceName) },
            { id: 'food-generates-wealth', requirement: '食神生财方向', status: foodToWealth.length ? 'present' : 'undetermined', evidence: foodToWealth.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
            { id: 'robber-transformed', requirement: '化劫救财实际成立', status: 'undetermined' },
          ],
          reason: '已核劫财、透食神与食神生财的可见方向；是否实际化劫、财是否得存仍未核，不计为有效救应。',
        });
      }
      if (ctx.has('正官')) {
        const officers = occurrencesByGod(ctx, '正官');
        const wealthToOfficer = generationPairs(wealth, officers);
        const officerToRobber = ctx.visibleControlPairs(['正官'], ['劫财']);
        const sameOfficer = wealthToOfficer.filter(({ target }) => officerToRobber.some(({ from }) =>
          from.key === target.key && from.stem === target.stem));
        routes.push({
          candidate: true,
          text: '财逢劫而生官以制之',
          rescueCause: 'wealth_threatened_by_robber',
          rescuedTargets: [...new Set(sameOfficer
            .filter(({ source }) => source.layer === '透干')
            .map(({ source }) => `stem:${source.key}`))],
          detail: `财格见劫财与正官${ctx.sees('正官') ? '透干' : '仅藏'}；对应“生官以制劫”路线，${wealthToOfficer.length ? `见财生官方向（${wealthToOfficer.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`).join('、')}）` : '尚未核出财生正官方向'}；${officerToRobber.length ? `见透官克透劫方向（${officerToRobber.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`).join('、')}）` : '正官制劫的透干关系未证'}；是否实际救财未核。`,
          verifiedSubconditions: [
            { id: 'robber-present', requirement: '财逢劫', status: 'present', evidence: occurrencesByGod(ctx, '劫财').map(occurrenceName) },
            { id: 'officer-present', requirement: '见正官', status: 'present', evidence: officers.map(occurrenceName) },
            { id: 'wealth-generates-officer', requirement: '财生官方向', status: wealthToOfficer.length ? 'present' : 'undetermined', evidence: wealthToOfficer.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
            { id: 'officer-controls-robber', requirement: '官制劫作用', status: officerToRobber.length ? 'present' : 'undetermined', evidence: officerToRobber.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
            { id: 'wealth-preserved', requirement: '制劫救财实际成立', status: 'undetermined' },
          ],
          reason: '已核财、正官、劫财与可见生克方向；官是否实际制劫、财是否得存仍未核，不计为有效救应。',
        });
      }
      return routes.length ? routes : null;
    },
  },
  {
    id: 'jiu-cai-feng-sha-shi-zhi',
    kind: '救应',
    patterns: ['正财格', '偏财格'],
    resolvesFailureIds: ['bai-cai-tou-sha'],
    sourceReferences: [CLASSIC_SOURCE('论财', 34)],
    text: '逢煞而食神制煞以生财，或存财而合煞。',
    test: ctx => {
      if (!ctx.sees('七杀')) return null;
      const food = ctx.visibleByGod('食神');
      const chain = exposedWealthFeedsKilling(ctx);
      if (chain && food.length === 1 && exposedUnbound(ctx, food[0])
        && stableRootKeys(ctx, food[0].stem, true).length > 0
        && stemGeneratesStem(food[0], chain.wealth)
        && ctx.visibleControlPairs(['食神'], ['七杀']).some(({ from, to }) => from.key === food[0].key
          && to.key === chain.kill.key)) return {
        verifiedCondition: true, evidenceScope: 'project_food_controls_same_kill',
        actionVerified: true, verifiedFailureId: 'bai-cai-tou-sha',
        rescueCause: 'wealth_exposed_with_kill', verifiedCause: 'wealth_exposed_with_kill',
        rescuedTargets: [chain.target], verifiedTargetKeys: [chain.target],
        detail: `${occurrenceName(food[0])}有稳定根且不受合，克的是同一颗受财滋养的${occurrenceName(chain.kill)}，同时生${occurrenceName(chain.wealth)}。按项目的制杀、生财及对象对应条件确认救应。`,
      };
      const hiddenFood = ctx.has('食神') && food.length === 0;
      const combinations = ctx.combinationsForGods('七杀');
      const visibleKill = ctx.visibleByGod('七杀');
      const exposedWealth = ctx.visibleByGod('正财', '偏财');
      const visiblePeers = ctx.visibleByGod('劫财');
      const official = ctx.visibleByGod('正官');
      const monthWealth = ctx.facts.monthHidden?.[0];
      let combinationEvidence = null;
      if (hiddenFactsIntegrity(ctx.facts).complete && visibleKill.length === 1 && official.length === 1
        && visiblePeers.length === 1 && combinations.length === 1 && combinations[0].with === visiblePeers[0].stem
        && ['正财', '偏财'].includes(monthWealth?.tenGod)
        && stableRootKeys(ctx, monthWealth.stem).includes('month') && stableRootKeys(ctx, official[0].stem, true).length > 0
        && exposedUnbound(ctx, official[0]) && stemGeneratesStem(monthWealth, official[0])) {
        const [kill] = visibleKill;
        const [peer] = visiblePeers;
        const remainingKillRoots = ctx.hiddenByGod('七杀');
        const intactKillKeys = new Set(stableRootKeys(ctx, kill.stem));
        const intactKillRoots = remainingKillRoots.filter(root => intactKillKeys.has(root.key));
        const retainedOfficialRoots = stableRootKeys(ctx, official[0].stem);
        const peerRoots = stableRootKeys(ctx, peer.stem);
        const selected = onlyAdjacentPair(ctx, peer, kill) && remainingKillRoots.length === 0
          && peerRoots.length > 0 && retainedOfficialRoots.length > 0;
        combinationEvidence = {
        detail: `财格官杀并透，唯一透杀与劫财有合，另一个官星有根且未受合。${selected
          ? '七杀全盘无同干藏根，合方有根且无争合；按项目狭义充分条件，留官路线成立。'
          : intactKillRoots.length
            ? `七杀仍有独立同干根（${intactKillRoots.map(occurrenceName).join('、')}），只确认合了透杀，留存的藏根尚无对应制合依据。`
            : remainingKillRoots.length
              ? '七杀藏根所在支受扰，仍须核扰动是否伤根；只确认合了透杀。'
              : '保留合杀与留官的两个作用对象；实际去杀仍待核。'}`,
        ...(selected ? { sourceDecision: {
          status: 'rescued', cause: `${occurrenceName(kill)}与${occurrenceName(official[0])}并透`,
          action: `${occurrenceName(peer)}仅合无根杀，保留${occurrenceName(official[0])}及其根位${retainedOfficialRoots.map(key => POSITION_COLUMNS[key]).join('、')}`,
          scope: '只确认这颗透杀的局部去留，合化、其他藏神作用及全格成败另判。条件为项目口径。',
        } } : {}),
        verifiedSubconditions: [
          { id: 'mixed-kill-combined', requirement: '七杀参与单一五合', status: 'present', evidence: [occurrenceName(visibleKill[0])] },
          { id: 'officer-unbound-rooted', requirement: '另一官星有根且不受合', status: 'present', evidence: [occurrenceName(official[0])] },
          { id: 'independent-killing-root', requirement: '透杀之外是否保留独立同干藏根',
            status: intactKillRoots.length ? 'present' : remainingKillRoots.length ? 'undetermined' : 'absent',
            evidence: remainingKillRoots.map(root => `${occurrenceName(root)}（${intactKillKeys.has(root.key) ? '未见该支冲刑害破' : '根支受扰'}）`) },
          { id: 'killing-removed', requirement: '去杀留官的项目充分条件',
            status: selected ? 'present' : intactKillRoots.length ? 'absent' : 'undetermined',
            evidence: [...remainingKillRoots.map(occurrenceName), ...retainedOfficialRoots.map(key => POSITION_COLUMNS[key])] },
        ],
        };
      }
      if (hiddenFactsIntegrity(ctx.facts).complete && visibleKill.length === 1 && exposedWealth.length === 1
        && visiblePeers.length === 1 && combinations.length === 1 && combinations[0].with === visiblePeers[0].stem
        && !ctx.sees('正官') && exposedUnbound(ctx, exposedWealth[0])
        && stableRootKeys(ctx, exposedWealth[0].stem, true).length > 0) {
        const samePair = ctx.relations.filter(row => row.type === '天干五合' && row.columns?.split(' × ')
          .some(position => [POSITION_COLUMNS[visibleKill[0].key], POSITION_COLUMNS[visiblePeers[0].key]].includes(position)));
        if (samePair.length === 1) combinationEvidence = {
          detail: '唯一透杀只与一位透劫相合，财保持根气且未被合住，符合第34篇合煞存财的局部充分结构。',
          sourceDecision: { status: 'rescued', cause: `${occurrenceName(visibleKill[0])}与财格争势`,
            action: `${occurrenceName(visiblePeers[0])}合同一七杀；${occurrenceName(exposedWealth[0])}有稳定根且无合绊`,
            scope: '按项目单一合杀、财有根的窄例确认局部去留；藏杀、合化及全局破救另判。' },
        };
      }
      const controlPairs = ctx.visibleControlPairs(['食神'], ['七杀']);
      const foodToWealth = generationPairs(occurrencesByGod(ctx, '食神'),
        occurrencesByGod(ctx, '正财', '偏财'));
      const routes = [];
      const rescueRoutes = [];
      if (ctx.has('食神')) {
        rescueRoutes.push({ id: 'food-controls-kill-and-generates-wealth',
          rescueCause: 'wealth_exposed_with_kill',
          rescuedTargets: [...new Set(controlPairs.map(({ to }) => `stem:${to.key}`))],
          missingConditions: ['食神制杀的实际作用', '生财与存财的实际作用'] });
        routes.push(`食神制杀生财路线：食神${food.length
          ? `透于${food.map(item => `${item.position}${item.stem}`).join('、')}`
          : '仅藏支'}；${controlPairs.length
          ? `可见食神克七杀关系（${controlPairs.map(({ from, to }) => `${from.stem}克${to.stem}`).join('、')}）`
          : '未见透干食神克透干七杀关系'}；${foodToWealth.length
          ? `另见食神生财方向（${foodToWealth.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`).join('、')}）`
          : '未核出食神生财方向'}；制杀与生财是否实际成立仍待核`);
      }
      if (combinations.length) {
        rescueRoutes.push({ id: 'combine-kill-preserve-wealth',
          rescueCause: 'wealth_exposed_with_kill',
          rescuedTargets: [...new Set(combinations.filter(hit => hit.position)
            .map(hit => `stem:${({ 年柱: 'year', 月柱: 'month', 时柱: 'hour' })[hit.position] ?? hit.position}`))],
          missingConditions: ['合杀是否实际合去', '财是否因此得存'] });
        routes.push(`合杀存财路线：${combinations.map(hit => `${hit.position}七杀${hit.stem}与${hit.with}（${hit.columns}）有天干五合记录`).join('；')}；${combinationEvidence?.detail ?? '合化、合去及存财效果待核'}`);
      }
      if (!routes.length) return null;
      return {
        candidate: true,
        rescueCause: 'wealth_exposed_with_kill',
        rescuedTargets: [...new Set(rescueRoutes.flatMap(route => route.rescuedTargets))],
        rescueRoutes,
        ...(combinationEvidence?.sourceDecision ? { sourceDecision: combinationEvidence.sourceDecision } : {}),
        detail: routes.join('；另一路：') + (hiddenFood ? '；另见藏食神，不等于透食神已制杀' : ''),
        reason: '《子平真诠·论财》第15段并列“食神制煞以生财”与“存财而合煞”两路。分别报告食神的透藏和可见克向、七杀合干记录；若两路线索同盘并见，仍只列竞争候选，不能双计格成，也不把关系共现判成制杀、合去或格成。',
        resolvableBy: ['分别核食神制杀、生财作用链', '核七杀五合是否合化或合去并能存财', '判断两路在本盘是否并见及主次'],
        verifiedSubconditions: [
          ...(combinationEvidence?.verifiedSubconditions ?? []),
          { id: 'food-controls-kill', requirement: '透食神克透七杀方向',
            status: controlPairs.length ? 'present' : 'undetermined',
            evidence: controlPairs.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'food-generates-wealth', requirement: '食神生财方向',
            status: foodToWealth.length ? 'present' : 'undetermined',
            evidence: foodToWealth.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'kill-stem-combination', requirement: '七杀参与天干五合',
            status: combinations.length ? 'present' : 'undetermined',
            evidence: combinations.map(hit => `${hit.position}${hit.stem}与${hit.with}合（${hit.columns}）`) },
          { id: 'kill-controlled-wealth-preserved', requirement: '制杀或合杀后财得存的实际作用', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'ZQ34-18',
    kind: '救应',
    patterns: ['正财格', '偏财格'],
    source: CLASSIC_SOURCE('论财', 34),
    resolvesFailureIds: ['bai-cai-tou-sha'],
    text: '有财用煞印者，党煞为忌，印以化之，格成富局。',
    test: ctx => {
      if (!ctx.sees('七杀') || !ctx.has('正财', '偏财')
        || !ctx.has('正印', '偏印')) return null;
      const labels = { year: '年干', month: '月干', day: '日干', hour: '时干' };
      const visible = gods => ctx.visibleByGod(...gods)
        .map(item => `${labels[item.key] ?? item.key}${item.stem}${item.tenGod}`);
      const hidden = gods => Object.entries(ctx.facts.hidden ?? {}).flatMap(([column, items]) =>
        (items ?? []).filter(item => gods.includes(item.tenGod))
          .map(item => `${labels[column] ?? column}藏${item.stem}${item.tenGod}`));
      const wealth = ['正财', '偏财'];
      const seals = ['正印', '偏印'];
      const killToSeal = generationPairs(occurrencesByGod(ctx, '七杀'),
        occurrencesByGod(ctx, ...seals));
      const wealthToKill = generationPairs(occurrencesByGod(ctx, ...wealth),
        occurrencesByGod(ctx, '七杀'));
      const wealthDamagesSeal = ctx.visibleControlPairs(wealth, seals);
      const detail = [
        `财${ctx.sees(...wealth) ? `透（${visible(wealth).join('、')}）` : `仅藏见（${hidden(wealth).join('、')}）`}`,
        `七杀透（${visible(['七杀']).join('、')}）`,
        `印${ctx.sees(...seals) ? `透（${visible(seals).join('、')}）` : `仅藏见（${hidden(seals).join('、')}）`}`,
      ].join('；');
      return {
        candidate: true,
        rescueCause: 'wealth_exposed_with_kill',
        rescuedTargets: [...new Set(killToSeal
          .filter(({ source }) => source.layer === '透干')
          .map(({ source }) => `stem:${source.key}`))],
        detail: `第34篇“财用煞印、印以化煞”结构候选：${detail}。与通论“财透七煞”败条并见；是否以财党煞、印化煞并保护日主，及此路线能否救同一败因，仍待核。`,
        reason: '第10篇财透七煞的败条与第34篇财用煞印的特殊路线不能互相抹去。此条只记录财、透杀、印的结构并关联该败因；不因印星存在就断定杀已化、财已不杂印或格已成。第34篇赵侍郎命例录文不全，不能据其命例校准此路线。',
        resolvableBy: ['核财是否党杀成忌及印是否实际化杀', '核印是否透、有根并能护身', '核是否构成对财透七杀败因的有效救应', '补核赵侍郎命例及第34篇文本层级'],
        verifiedSubconditions: [
          { id: 'wealth-generates-kill', requirement: '财生透杀方向',
            status: wealthToKill.length ? 'present' : 'undetermined',
            evidence: wealthToKill.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'kill-generates-seal', requirement: '透杀生印方向',
            status: killToSeal.length ? 'present' : 'undetermined',
            evidence: killToSeal.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'wealth-damages-seal', requirement: '透财克透印方向',
            status: wealthDamagesSeal.length ? 'present' : 'undetermined',
            evidence: wealthDamagesSeal.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'seal-transforms-kill-and-preserves-pattern', requirement: '印化杀、护身且救财格实际成立', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'jiu-yin-feng-cai-jie',
    kind: '救应',
    patterns: ['正印格', '偏印格'],
    resolvesFailureIds: ['bai-yin-qing-cai'],
    text: '印逢财而劫财以解之，或合财而存印。',
    test: ctx => {
      if (!ctx.sees('正财', '偏财')) return null;
      const hits = ctx.combinationsForGods('正财', '偏财');
      const routes = [];
      if (ctx.has('劫财')) {
        const controls = ctx.visibleControlPairs(['劫财'], ['正财', '偏财']);
        const seal = ctx.visibleByGod('正印', '偏印');
        const wealth = ctx.visibleByGod('正财', '偏财');
        const robber = ctx.visibleByGod('劫财');
        const harm = ctx.visibleControlPairs(['正财', '偏财'], ['正印', '偏印']);
        const chain = controls.length === 1 && harm.length === 1 && controls[0].to.key === harm[0].from.key
          && robber.length === 1 && wealth.length === 1 && seal.length === 1 && hiddenFactsIntegrity(ctx.facts).complete
          && !ctx.damaged.length && !ctx.brokenOnly.length && !ctx.relations.some(row => row.type === '天干五合')
          && seal[0].stem === ctx.facts.monthHidden?.[0]?.stem
          && stableRootKeys(ctx, robber[0].stem, true).length >= 2
          && stableRootKeys(ctx, robber[0].stem).length > 0
          && stableRootKeys(ctx, wealth[0].stem).length <= 1;
        routes.push({
          candidate: true, text: '印逢财而劫财以解之',
          rescueCause: 'exposed_wealth_harms_seal',
          rescuedTargets: [...new Set(controls.map(({ to }) => `stem:${to.key}`))],
          ...(chain ? { sourceDecision: {
            status: 'rescued', cause: `${occurrenceName(wealth[0])}克${occurrenceName(seal[0])}`,
            action: `${occurrenceName(robber[0])}克同一财星，劫有同干根及多柱同类根，月令印未见冲破`,
            scope: '项目按作用对象与根气确认这一处劫制财存印；不拿局部救应代替印轻财重或全格高低判断。',
          } } : {}),
          detail: `印格透财而见劫财，列“劫财解财存印”路线；${controls.length ? `透劫克透财方向可见（${controls.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`).join('、')}）` : '透劫克这颗透财的关系未证'}；实际解财存印仍须核验。`,
          reason: '盘中见劫财不等于劫财已解除伤印的财；克向与柱位须对应，印是否得存仍未核，不计有效救应。',
          verifiedSubconditions: [
            { id: 'wealth-exposed', requirement: '印逢透财', status: 'present', evidence: ctx.visibleByGod('正财', '偏财').map(occurrenceName) },
            { id: 'robber-present', requirement: '见劫财', status: 'present', evidence: occurrencesByGod(ctx, '劫财').map(occurrenceName) },
            { id: 'robber-controls-same-wealth', requirement: '劫财克伤印之财', status: controls.length ? 'present' : 'undetermined', evidence: controls.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
            { id: 'seal-preserved', requirement: '解财存印实际成立', status: 'undetermined' },
          ],
        });
      }
      if (hits.length > 0) routes.push({
        candidate: true, text: '合财而存印',
        rescueCause: 'exposed_wealth_harms_seal',
        rescuedTargets: [...new Set(hits.map(hit => `stem:${({ 年柱: 'year', 月柱: 'month', 时柱: 'hour' })[hit.position] ?? hit.position}`))],
        detail: `印格透财参与天干五合候选：${hits.map(hit => `${hit.position}${hit.tenGod}${hit.stem}与${hit.with}（${hit.columns}）`).join('；')}；对应“合财存印”路线，合是否去财及存印效果未核。`,
        reason: '五合只证明有合的结构，不能自动等于财已合去或印星得存。',
        verifiedSubconditions: [
          { id: 'wealth-exposed', requirement: '印逢透财', status: 'present', evidence: ctx.visibleByGod('正财', '偏财').map(occurrenceName) },
          { id: 'wealth-combined', requirement: '财参与天干五合', status: 'present', evidence: hits.map(hit => `${hit.position}${hit.stem}合${hit.with}（${hit.columns}）`) },
          { id: 'wealth-removed-seal-preserved', requirement: '合财存印实际成立', status: 'undetermined' },
        ],
      });
      return routes.length ? routes : null;
    },
  },
  {
    id: 'jiu-shi-feng-xiao',
    kind: '救应',
    patterns: ['食神格'],
    resolvesFailureIds: ['bai-shi-xiao'],
    text: '食逢枭而就煞以成格，或生财以护食。',
    test: ctx => {
      const visibleXiao = ctx.sees('偏印');
      const hiddenXiao = ctx.hiddenByGod('偏印');
      if (!visibleXiao && hiddenXiao.length === 0) return null;
      const xiaoState = visibleXiao
        ? '透枭'
        : `藏枭（${hiddenXiao.map(item => `${item.position}${ctx.facts.branches?.[item.key] ?? ''}藏${item.stem}`).join('、')}；透藏口径待核）`;
      const routes = [];
      const food = occurrencesByGod(ctx, '食神');
      const wealth = occurrencesByGod(ctx, '正财', '偏财');
      if (ctx.has('七杀')) routes.push({
        candidate: true,
        rescueCause: 'exposed_xiao_threatens_food',
        rescuedTargets: [],
        text: '食逢枭而就煞候选',
        detail: `食神格见${xiaoState}与七杀（${ctx.visibleByGod('七杀').map(item => `${item.key}干透${item.stem}`).join('、') || '七杀仅藏支'}）；对应“就煞以成格”路线。`,
        reason: '“就煞”表示取用主线可能转向七杀，不等于盘中出现七杀就已弃食就煞；取用主次、枭与食神关系及杀的实际作用仍待核。',
        verifiedSubconditions: [
          { id: 'xiao-present', requirement: '食神逢枭', status: 'present', evidence: occurrencesByGod(ctx, '偏印').map(occurrenceName) },
          { id: 'kill-present', requirement: '七杀可另取', status: 'present', evidence: occurrencesByGod(ctx, '七杀').map(occurrenceName) },
          { id: 'food-abandoned-kill-used', requirement: '弃食就煞实际成立', status: 'undetermined' },
        ],
        openQuestions: ['是否确已弃食就煞而非仍以食神为主', '七杀透藏与根气是否满足本格条件', '枭、食、杀之间的制化和去留是否成立'],
      });
      if (wealth.length) {
        const foodToWealth = generationPairs(food, wealth);
        const wealthControlsXiao = ctx.visibleControlPairs(['正财', '偏财'], ['偏印']);
        const sameWealth = foodToWealth.flatMap(pair => wealthControlsXiao
          .filter(control => pair.target.key === control.from.key
            && pair.target.stem === control.from.stem)
          .map(control => ({ pair, control })));
        routes.push({
        candidate: true,
        rescueCause: 'exposed_xiao_threatens_food',
        rescuedTargets: [...new Set(sameWealth.map(({ control }) => `stem:${control.to.key}`))],
        text: '食逢枭而生财护食候选',
        detail: `食神格见${xiaoState}与财（${ctx.visibleByGod('正财', '偏财').map(item => `${item.key}干透${item.stem}${item.tenGod}`).join('、') || '财星仅藏支'}）；对应“生财以护食”路线。${sameWealth.length ? `同一财星承接食神生向并克透枭（${sameWealth.map(({ pair, control }) => `${occurrenceName(pair.source)}生${occurrenceName(pair.target)}克${occurrenceName(control.to)}`).join('、')}）` : '尚未核到同一财星承食生并制枭的透干关系'}。`,
        reason: '见财不等于财已制枭护食；须核财与偏印的实际作用、财是否伤及其他格神及其是否构成有效救应。',
        verifiedSubconditions: [
          { id: 'xiao-present', requirement: '食神逢枭', status: 'present', evidence: occurrencesByGod(ctx, '偏印').map(occurrenceName) },
          { id: 'food-generates-wealth', requirement: '食神生财方向', status: foodToWealth.length ? 'present' : 'undetermined', evidence: foodToWealth.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'same-wealth-controls-xiao', requirement: '同一财星制枭', status: sameWealth.length ? 'present' : 'undetermined', evidence: sameWealth.map(({ pair, control }) => `${occurrenceName(pair.target)}克${occurrenceName(control.to)}`) },
          { id: 'food-protected', requirement: '财制枭护食实际成立', status: 'undetermined' },
        ],
        openQuestions: ['财是否实际制枭护食', '财星透藏与根气是否足以成救', '是否同时损及官杀或改变格局主线'],
      });
      }
      return routes.length ? routes : null;
    },
  },
  {
    id: 'jiu-sha-shi-zhi-yin-hu',
    kind: '救应',
    patterns: ['七杀格'],
    resolvesCautionIds: ['ji-sha-shi-zhi-you-yin'],
    text: '煞逢食制，印来护煞，而逢财以去印存食。',
    test: ctx => {
      if (!ctx.has('食神') || !ctx.sees('正印', '偏印')
        || !ctx.sees('正财', '偏财')) return null;
      const foodKills = [
        ...ctx.visibleControlPairs(['食神'], ['七杀']),
        ...controlDirectionPairs(ctx.visibleByGod('食神'),
          occurrencesByGod(ctx, '七杀').filter(item => item.layer === '藏干')),
      ];
      const sealsRestrainFood = ctx.visibleControlPairs(['正印', '偏印'], ['食神']);
      const wealthRemovesSeal = ctx.visibleControlPairs(['正财', '偏财'], ['正印', '偏印']);
      const sameSeal = sealsRestrainFood.flatMap(sealFood => wealthRemovesSeal
        .filter(wealthSeal => wealthSeal.to.key === sealFood.from.key)
        .map(wealthSeal => ({ sealFood, wealthSeal })));
      return {
        candidate: true,
        rescueCause: 'seal_obstructs_food_control_of_kill',
        rescuedTargets: [...new Set(sameSeal.map(({ sealFood }) => `stem:${sealFood.from.key}`))],
        detail: `七杀格见食神、透印、透财；${foodKills.length ? '食神克七杀五行方向可见（藏杀只作跨层线索）' : '食神制七杀方向未证'}；${sealsRestrainFood.length ? '印克食神透干方向可见' : '印克食神透干方向未证'}；${sameSeal.length ? `财克制食之同一透印方向可见（${sameSeal.map(({ sealFood, wealthSeal }) => `${occurrenceName(wealthSeal.from)}克${occurrenceName(sealFood.from)}`).join('、')}）` : '财去同一护杀之印的透干关系未证'}；去印存食及制杀救格的实际作用仍未核。`,
        reason: '原文要求食制煞、印护煞与财去印存食构成连续作用。各十神存在或单独生克方向均不足以证明这条作用链已完成；仅列条件事实，不作有效救应。',
        verifiedSubconditions: [
          { id: 'food-controls-kill', requirement: '食神制煞', status: foodKills.length ? 'present' : 'undetermined',
            evidence: foodKills.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'seal-restrains-food', requirement: '印护煞而制食', status: sealsRestrainFood.length ? 'present' : 'undetermined',
            evidence: sealsRestrainFood.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
          { id: 'wealth-removes-same-seal', requirement: '财去制食之同一印', status: sameSeal.length ? 'present' : 'undetermined',
            evidence: sameSeal.map(({ sealFood, wealthSeal }) => `${occurrenceName(wealthSeal.from)}克${occurrenceName(sealFood.from)}，后者克${occurrenceName(sealFood.to)}`) },
          { id: 'food-preserved-kill-restrained', requirement: '存食制煞实际成立', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'jiu-shang-sheng-cai-tou-sha-he',
    kind: '救应',
    patterns: ['伤官格'],
    resolvesFailureIds: ['bai-shang-sheng-cai-dai-sha'],
    text: '伤官生财透煞而煞逢合。',
    test: ctx => {
      if (!ctx.has('正财', '偏财')) return null;
      const hits = ctx.combinationsForGods('七杀');
      if (!hits.length) return null;
      const hurtToWealth = generationPairs(occurrencesByGod(ctx, '伤官'),
        occurrencesByGod(ctx, '正财', '偏财'));
      return {
        candidate: true,
        rescueCause: 'hurt_generates_wealth_supporting_kill',
        rescuedTargets: [...new Set(hits.map(hit => `stem:${({ 年柱: 'year', 月柱: 'month', 时柱: 'hour' })[hit.position] ?? hit.position}`))],
        detail: `伤官格见财，透出七杀参与天干五合候选：${hits.map(hit => `${hit.position}七杀${hit.stem}与${hit.with}（${hit.columns}）`).join('；')}；${hurtToWealth.length
          ? `见伤官生财方向（${hurtToWealth.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`).join('、')}）`
          : '尚未核出伤官生财方向'}；是否合杀存财、伤官生财实际成立仍未核。`,
        reason: '伤官生财与合杀须分别核对；五合记录只证明七杀参与合，不证明合去七杀，生财方向也不证明财得到保存。',
        verifiedSubconditions: [
          { id: 'hurt-generates-wealth', requirement: '伤官生财方向',
            status: hurtToWealth.length ? 'present' : 'undetermined',
            evidence: hurtToWealth.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
          { id: 'kill-combination', requirement: '透七杀参与五合', status: 'present',
            evidence: hits.map(hit => `${hit.position}${hit.stem}与${hit.with}合（${hit.columns}）`) },
          { id: 'kill-removed-wealth-preserved', requirement: '合杀后存财并承接格局主线', status: 'undetermined' },
        ],
      };
    },
  },
  {
    id: 'jiu-ren-yong-guan-sha-zhong-yin',
    kind: '救应',
    patterns: ['阳刃格'],
    source: CLASSIC_SOURCE('论阳刃', 44),
    text: '阳刃制刃带伤食而贵：印护、煞太重而食裁损、官煞竞出而合去取清，分别核其作用。',
    test: ctx => {
      const results = [];
      const visible = ctx.facts.visible;
      const visibleGod = god => visible.filter(item => item.tenGod === god);
      const visibleStem = stem => visible.find(item => item.stem === stem);
      const hurtSealPairs = ctx.combinationsForGods('伤官').filter(pair =>
        ['正印', '偏印'].includes(visibleStem(pair.with)?.tenGod));
      if (hurtSealPairs.length) results.push({
        candidate: true,
        text: '阳刃伤官被印合护刃候选',
        detail: `见伤官与印星天干五合结构（${hurtSealPairs.map(pair => `${pair.stem}伤官与${pair.with}${visibleStem(pair.with)?.tenGod}（${pair.columns}）`).join('、')}），对应第44篇“或是印护”例式；是否确为用印护刃、合伤有效及全局得救未核。`,
        reason: '原文例以戊合癸伤称“印护”；这里只识别透干五合关系，不据共现认定合去伤官或救应成立。',
          verifiedSubconditions: [
            { id: 'hurting-seal-combination', requirement: '透伤官与透印天干五合', status: 'present', evidence: hurtSealPairs.map(pair => ({ hurting: pair.stem, seal: pair.with, columns: pair.columns })) },
            { id: 'hurting-damages-blade-control', requirement: '伤官实际损及官杀制刃主线', status: 'undetermined' },
            { id: 'seal-protects-blade', requirement: '印合伤并有效护刃', status: 'undetermined' },
          ],
        resolvableBy: ['核对伤官是否实际损及官杀制刃主线', '核五合是否绊/化并确实去伤', '与对应败条及其他救应逐项关联'],
      });

      const exposedSha = visibleGod('七杀');
      const exposedFood = visibleGod('食神');
      if (exposedSha.length >= 2 && exposedFood.length) {
        const shaRoots = exposedSha.map(sha => {
          const locations = Object.entries(ctx.facts.hidden ?? {}).flatMap(([column, items]) =>
            (items ?? []).filter(item => item.stem === sha.stem).map(() => `${column}藏${sha.stem}`));
          return `${sha.stem}（${locations.length ? locations.join('、') : '未见同干藏根'}）`;
        });
        results.push({
          candidate: true,
          text: '阳刃七杀重、食神裁损候选',
          detail: `七杀透${exposedSha.length}处（${shaRoots.join('；')}），另见食神透（${exposedFood.map(item => item.stem).join('、')}），对应第44篇“煞两透而根太重，食以制之”结构；“根太重”与食神是否足以裁损未判。`,
          reason: '透杀重复与食神透出只是例式结构候选；原文轻重无通用阈值，不以两次透出直接判杀重或救应成功。',
          verifiedSubconditions: [
            { id: 'killing-exposed-twice', requirement: '七杀两透', status: 'present', evidence: exposedSha.map(item => ({ stem: item.stem, position: item.position })) },
            { id: 'food-exposed', requirement: '食神透干', status: 'present', evidence: exposedFood.map(item => ({ stem: item.stem, position: item.position })) },
            { id: 'killing-root-heavy', requirement: '七杀根太重', status: 'undetermined', evidence: shaRoots },
            { id: 'food-restrains-heavy-killing', requirement: '食神实际裁损过重七杀', status: 'undetermined' },
          ],
          resolvableBy: ['依据原文命例核七杀根气与实际轻重', '核食神是否有力制杀且没有伤及格局主线', '关联本盘具体败条后再判断救应'],
        });
      }

      const exposedOfficer = visibleGod('正官');
      const clearOfficerPairs = ctx.combinationsForGods('正官').filter(pair =>
        exposedOfficer.some(officer => officer.stem === pair.stem)
        && ['食神', '伤官', '正印', '偏印'].includes(visibleStem(pair.with)?.tenGod));
      if (exposedOfficer.length && exposedSha.length && clearOfficerPairs.length) results.push({
        candidate: true,
        text: '阳刃官杀并见、合官取清候选',
        detail: `正官、七杀皆透，且正官参与天干五合（${clearOfficerPairs.map(pair => `${pair.stem}官与${pair.with}（${pair.columns}）`).join('、')}），对应第44篇“官煞竞出…合官…煞纯而不杂”例式；去官留杀是否有效、合者身份及清纯结果未核。`,
        reason: '只记录官杀并透与合官关系；不能仅凭合局记录断定官已去、杀已取清或救应成功。',
        verifiedSubconditions: [
          { id: 'officer-and-killing-exposed', requirement: '官杀并透', status: 'present', evidence: { officer: exposedOfficer.map(item => ({ stem: item.stem, position: item.position })), killing: exposedSha.map(item => ({ stem: item.stem, position: item.position })) } },
          { id: 'officer-combined', requirement: '透官参与天干五合', status: 'present', evidence: clearOfficerPairs.map(pair => ({ officer: pair.stem, with: pair.with, columns: pair.columns })) },
          { id: 'officer-removed-killing-clear', requirement: '合去官后七杀取清并制刃', status: 'undetermined' },
        ],
        resolvableBy: ['核合官之神是否实际合去正官', '核七杀是否因此独清并能制刃', '关联本盘官杀混杂败条后判断救应'],
      });

      if (!results.length && ctx.has('正官', '七杀') && ctx.has('伤官', '食神')
        && ctx.sees('正印', '偏印')) results.push({
        candidate: true,
        text: '阳刃官杀带伤食、印星并见待核',
        detail: '官杀、伤食与印星共现，但未识别到第44篇所举印合伤、重杀用食裁损、官杀合去取清三种具体结构；不能据共现判印护或救应。',
        reason: '第44篇列举的三种救应有各自作用条件，不把十神同见当作其一已经成立。',
        verifiedSubconditions: [
          { id: 'mixed-stars-present', requirement: '官杀、伤食、印星共见', status: 'present' },
          { id: 'specific-rescue-route', requirement: '印合伤、食裁重杀或合官取清的具体作用路线', status: 'undetermined' },
        ],
        resolvableBy: ['逐项核对印合伤、杀重食制、合官取清结构', '把候选与本盘具体败条对应并核作用链'],
      });
      return results;
    },
  },
  {
    id: 'jiu-lu-yong-guan-shang-he',
    kind: '救应',
    requiredMonthMode: 'lu-jie',
    patterns: ['建禄格', '月劫格'],
    source: CLASSIC_SOURCE('论建禄月劫', 46),
    text: '建禄月劫用官，遇伤而伤被合，用财带煞而煞被合，是谓之救应也。',
    test: ctx => {
      const routes = [];
      const shangHits = ctx.combinationsForGods('伤官');
      if (ctx.sees('正官') && shangHits.length > 0) {
        const hurtControlsOfficer = ctx.visibleControlPairs(['伤官'], ['正官']);
        routes.push({
          candidate: true,
          text: '用官遇伤而伤被合',
          detail: `用官遇伤而伤被合候选：${shangHits.map(hit => `${hit.position}伤官${hit.stem}与${hit.with}（${hit.columns}）`).join('；')}；${hurtControlsOfficer.length ? `见透伤克透官方向（${hurtControlsOfficer.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`).join('、')}）` : '透伤克这颗官的关系未证'}；是否确以官为用、合去伤官及合后存官未核。`,
          reason: '官伤关系与伤官参与五合是两项盘面事实；未确认合去伤官并保全用官，不计有效救应。',
          verifiedSubconditions: [
            { id: 'hurt-controls-officer', requirement: '透伤克透官方向',
              status: hurtControlsOfficer.length ? 'present' : 'undetermined',
              evidence: hurtControlsOfficer.map(({ from, to }) => `${occurrenceName(from)}克${occurrenceName(to)}`) },
            { id: 'hurt-stem-combined', requirement: '透伤官参与天干五合', status: 'present',
              evidence: shangHits.map(hit => `${hit.position}${hit.stem}与${hit.with}合（${hit.columns}）`) },
            { id: 'officer-used-and-preserved', requirement: '确以官为用且合伤存官', status: 'undetermined' },
          ],
        });
      }
      const shaHits = ctx.combinationsForGods('七杀');
      if (ctx.has('正财', '偏财') && shaHits.length > 0) {
        const wealthToKill = generationPairs(occurrencesByGod(ctx, '正财', '偏财'),
          ctx.visibleByGod('七杀'));
        routes.push({
          candidate: true,
          text: '用财带煞而煞被合',
          detail: `用财带煞而煞被合候选：${shaHits.map(hit => `${hit.position}七杀${hit.stem}与${hit.with}（${hit.columns}）`).join('；')}；${wealthToKill.length ? `见财生透杀方向（${wealthToKill.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`).join('、')}）` : '财生透杀方向未证'}；是否确以财为用、合去七杀及合后存财未核。`,
          reason: '财杀关系与七杀参与五合是两项盘面事实；未确认合去七杀并保全用财，不计有效救应。',
          verifiedSubconditions: [
            { id: 'wealth-generates-kill', requirement: '财生透杀方向',
              status: wealthToKill.length ? 'present' : 'undetermined',
              evidence: wealthToKill.map(({ source, target }) => `${occurrenceName(source)}生${occurrenceName(target)}`) },
            { id: 'kill-stem-combined', requirement: '透七杀参与天干五合', status: 'present',
              evidence: shaHits.map(hit => `${hit.position}${hit.stem}与${hit.with}合（${hit.columns}）`) },
            { id: 'wealth-used-and-preserved', requirement: '确以财为用且合杀存财', status: 'undetermined' },
          ],
        });
      }
      return routes.length ? routes : null;
    },
  },
];

/**
 * Auditable rule inventory metadata. Tests and the domain rule catalog consume
 * this instead of maintaining a second, hand-copied list of executable IDs.
 */
export const PATTERN_QUALITY_RULE_INDEX = Object.freeze(RULES.map(rule => Object.freeze({
  id: rule.id,
  kind: rule.kind,
  patterns: Object.freeze([...rule.patterns]),
  text: rule.text,
  resolvesFailureIds: Object.freeze([...(rule.resolvesFailureIds ?? [])]),
  resolvesCautionIds: Object.freeze([...(rule.resolvesCautionIds ?? [])]),
  ruleNature: rule.ruleNature ?? 'classical_condition',
  implementationStatus: patternQualityImplementationStatus(rule.id),
  source: rule.source ?? S.successFailure,
  sourceReferences: Object.freeze([...(rule.sourceReferences ?? [])]),
})));

export function judgePatternQuality(
  pattern,
  facts,
  relations = listNatalRelations(factsToPillars(facts)),
  { formation = null, strength = null } = {},
) {
  const ctx = buildContext(facts, pattern, relations, strength);
  const applicablePatternName = rulePatternName(pattern);
  const hits = { 成: [], 败: [], 带忌: [], 救应: [] };
  const checked = [];
  const candidates = [];
  const mainGodEvidence = mainPatternGodEvidence(applicablePatternName, facts);
  for (const rule of RULES) {
    const ruleSource = rule.source ?? S.successFailure;
    if (rule.requiredMonthMode === 'lu-jie' && !facts.luMonth && !facts.monthRobbery) {
      checked.push({ id: rule.id, kind: rule.kind, applicable: false,
        implementationStatus: patternQualityImplementationStatus(rule.id),
        detail: `取格标签为${applicablePatternName}，但月令事实未确认建禄或月劫（四库透劫不得代替），跳过第46篇专条。` });
      continue;
    }
    if (!rule.patterns.includes(applicablePatternName)) {
      checked.push({ id: rule.id, kind: rule.kind, applicable: false,
        implementationStatus: patternQualityImplementationStatus(rule.id) });
      continue;
    }
    const rawResult = rule.test(ctx);
    const results = (Array.isArray(rawResult) ? rawResult : [rawResult]).filter(Boolean);
    const implementationStatus = patternQualityImplementationStatus(rule.id);
    if (results.length && mainGodEvidence.status === 'absent') {
      checked.push({ id: rule.id, kind: rule.kind, applicable: true,
        hit: false, candidate: false, implementationStatus,
        skipReason: 'main_pattern_god_absent',
        verifiedSubconditions: [{
          id: 'main-pattern-god',
          requirement: `本格格主神须为${mainGodEvidence.names.join('或')}`,
          status: 'absent',
          evidence: mainGodEvidence.names,
        }],
        detail: `命盘完整十神事实未见该格主神（${mainGodEvidence.names.join('、')}），忽略条件共现，不登记成败候选。` });
      continue;
    }
    const incompleteImplementation = implementationStatus !== 'implemented';
    const formationGateUnresolved = patternRouteUnresolved(formation);
    const classifications = results.map(result => {
      if (result?.rejected === true) return {
        candidate: false, hit: false, rejected: true,
        detail: result.detail,
        verifiedSubconditions: result.verifiedSubconditions ?? [],
      };
      const verifiedCondition = typeof result === 'object' && result?.verifiedCondition === true;
      const candidate = Boolean(rule.ruleNature === 'program_heuristic' || result.candidate
        || (incompleteImplementation && !verifiedCondition)
        || mainGodEvidence.status === 'unknown'
        || formationGateUnresolved);
      const baseDetail = typeof result === 'string' ? result : result.detail;
      const detail = [
        baseDetail,
        mainGodEvidence.status === 'unknown'
          ? `格主神事实待核（${mainGodEvidence.reason}），不能确认${mainGodEvidence.names.join('、')}是否存在。`
          : null,
        formationGateUnresolved && result?.reason ? result.reason : null,
        formationGateUnresolved ? '取格层标记 formationEligible=false：月令本格或取用主线尚未定，此条只作候选条件，不得据本气候选计成格或格败。' : null,
      ].filter(Boolean).join('；');
      const source = result.source ?? ruleSource;
      const text = result.text ?? rule.text;
      if (candidate) {
        const incompleteReason = implementationStatus === 'partial'
          ? '当前程序只覆盖该条登记条件的一部分；命中只作候选，不计为格成/格败/救应定论。'
          : implementationStatus === 'unverified'
            ? '该条程序覆盖状态未核，不计为格成/格败/救应定论。'
            : null;
        const ruleReason = formationGateUnresolved
          ? `取格主线未定，不能确认本条格局规则当前适用于已选定的用神；条件事实保留为候选。${result?.reason ? ` ${result.reason}` : ''}`
          : mainGodEvidence.status === 'unknown'
          ? `格主神事实未核：${mainGodEvidence.reason}不能将格名本身当作命盘证据。${result.reason ? ` ${result.reason}` : ''}`
          : result.reason ?? rule.candidateReason
          ?? (rule.ruleNature === 'program_heuristic'
            ? '该条筛选使用程序权重或等级口径，尚未核定为古籍明文的可执行阈值。'
            : '该条仍有未完整覆盖或未核定的原文条件；当前命中只列候选，不作成败定论。');
        candidates.push({ id: rule.id, kind: rule.kind, text, detail,
          sourceReferences: rule.sourceReferences ?? [],
          ...(result.failureCause ? { failureCause: result.failureCause,
            affectedTargets: result.affectedTargets ?? [] } : {}),
          ...(result.rescueCause ? { rescueCause: result.rescueCause,
            rescuedTargets: result.rescuedTargets ?? [] } : {}),
          ...(result.rescueRoutes ? { rescueRoutes: result.rescueRoutes } : {}),
          ...(verifiedCondition ? { verifiedCondition: true,
            evidenceScope: result.evidenceScope ?? 'verified_subcondition' } : {}),
          ...(result.relatedSources ? { relatedSources: result.relatedSources } : {}),
          ...(result.disposition ? { disposition: result.disposition } : {}),
          ...(result.affectedRelations ? { affectedRelations: result.affectedRelations } : {}),
          ...(result.openQuestions ? { openQuestions: result.openQuestions } : {}),
          ...(result.verifiedSubconditions ? { verifiedSubconditions: result.verifiedSubconditions } : {}),
          ...(result.sourceDecision && !formationGateUnresolved && mainGodEvidence.status !== 'unknown'
            ? { sourceDecision: result.sourceDecision } : {}),
          ...(result.absenceRequirements ? { absenceRequirements: result.absenceRequirements } : {}),
          ...(result.absenceScope ? { absenceScope: result.absenceScope } : {}),
          ruleNature: rule.ruleNature ?? 'classical_condition',
          implementationStatus,
          reason: [ruleReason, incompleteReason].filter(Boolean).join(' '),
          resolvableBy: result.resolvableBy ?? rule.resolvableBy ?? [],
          resolvesFailureIds: result.resolvesFailureIds ?? rule.resolvesFailureIds ?? [],
          resolvesCautionIds: result.resolvesCautionIds ?? rule.resolvesCautionIds ?? [],
          actionVerified: result.actionVerified === true,
          verifiedFailureId: result.verifiedFailureId ?? null,
          ...(result.verifiedCause ? { verifiedCause: result.verifiedCause } : {}),
          ...(result.verifiedTargetKeys ? { verifiedTargetKeys: result.verifiedTargetKeys } : {}),
          source });
      } else {
        hits[rule.kind].push({
          id: rule.id, kind: rule.kind, text, detail,
          ...(result.evidenceScope ? { evidenceScope: result.evidenceScope } : {}),
          ...(result.ruledOutFailureIds ? { ruledOutFailureIds: result.ruledOutFailureIds } : {}),
          sourceReferences: rule.sourceReferences ?? [],
          ...(result.failureCause ? { failureCause: result.failureCause,
            affectedTargets: result.affectedTargets ?? [] } : {}),
          ...(result.rescueCause ? { rescueCause: result.rescueCause,
            rescuedTargets: result.rescuedTargets ?? [] } : {}),
          ...(result.rescueRoutes ? { rescueRoutes: result.rescueRoutes } : {}),
          ...(typeof result === 'object' && result.reason ? { reason: result.reason } : {}),
          ...(result.resolvableBy ?? rule.resolvableBy
            ? { resolvableBy: result.resolvableBy ?? rule.resolvableBy } : {}),
          ...(result.resolvesFailureIds ?? rule.resolvesFailureIds
            ? { resolvesFailureIds: result.resolvesFailureIds ?? rule.resolvesFailureIds } : {}),
          ...(result.resolvesCautionIds ?? rule.resolvesCautionIds
            ? { resolvesCautionIds: result.resolvesCautionIds ?? rule.resolvesCautionIds } : {}),
          ...(result.affectedRelations ? { affectedRelations: result.affectedRelations } : {}),
          ...(result.absenceRequirements ? { absenceRequirements: result.absenceRequirements } : {}),
          ...(result.absenceScope ? { absenceScope: result.absenceScope } : {}),
          ...(result.verifiedSubconditions ? { verifiedSubconditions: result.verifiedSubconditions } : {}),
          actionVerified: typeof result === 'object' && result.actionVerified === true,
          verifiedFailureId: typeof result === 'object' ? result.verifiedFailureId ?? null : null,
          ...(result.verifiedCause ? { verifiedCause: result.verifiedCause } : {}),
          ...(result.verifiedTargetKeys ? { verifiedTargetKeys: result.verifiedTargetKeys } : {}),
          source,
        });
      }
      return { candidate, hit: !candidate, rejected: false, detail };
    });
    const candidate = classifications.some(item => item.candidate);
    const hit = classifications.some(item => item.hit);
    const rejected = classifications.some(item => item.rejected);
    const detail = classifications.map(item => item.detail).filter(Boolean).join('；');
    checked.push({ id: rule.id, kind: rule.kind, applicable: true,
      hit,
      candidate,
      rejected,
      ...(rejected ? { verifiedSubconditions: classifications.flatMap(item => item.verifiedSubconditions ?? []) } : {}),
      implementationStatus,
      ruleNature: rule.ruleNature ?? 'classical_condition',
      detail: detail || null });
  }

  const cheng = hits.成.length;
  const bai = hits.败.length;
  const ji = hits.带忌.length;
  const jiu = hits.救应.length;
  // Keep rule correspondence separate from effectiveness. Rule candidates
  // carry the source-linked `resolvableBy` relation, but a candidate pair is
  // not proof that the rescue action actually occurred in this chart.
  const failureRecords = [...hits.败,
    ...candidates.filter(item => item.kind === '败').map(item => ({ ...item, matchStatus: 'candidate' }))];
  const rescueRecords = [...hits.救应,
    ...candidates.filter(item => item.kind === '救应').map(item => ({ ...item, matchStatus: 'candidate' }))];
  const rescueAssessment = assessRescueLinks(failureRecords, rescueRecords);
  const cautionRecords = [...hits.带忌,
    ...candidates.filter(item => item.kind === '带忌').map(item => ({ ...item, matchStatus: 'candidate' }))];
  const cautionAssessment = assessRescueLinks(cautionRecords, rescueRecords.map(item => ({
    ...item, resolvesFailureIds: item.resolvesCautionIds ?? [],
  })), { subjectLabel: '带忌条' });
  const failureEvidence = hits.败.length > 0 || candidates.some(candidate => candidate.kind === '败');
  // A candidate remains pending until its actual action is confirmed. A
  // matching rescue ID is not proof that it addresses this cause or target.
  const pendingCandidates = candidates.filter(candidate => !resolvesCompetingFailure(candidate, hits.成)
    && (candidate.kind !== '救应' || failureEvidence));
  // 「带忌」是成中有败的质量标记，不自动抹掉同盘已命中的明确成格条。
  // 它仍保留为待核候选，并在结果标签/解释中显式显示。
  const pendingQualityCandidates = pendingCandidates.filter(item => item.kind === '带忌');
  const blockingCandidates = pendingCandidates.filter(item => item.kind !== '带忌' || cheng === 0);

  let status;
  let label;
  if (cheng === 0 && bai === 0) { status = 'undetermined'; label = '未见明确成败条件'; }
  else if (bai === 0 && cheng > 0) { status = ji > 0 ? 'cheng_dai_ji' : 'cheng'; label = ji > 0 ? '成而带忌' : '格成'; }
  else if (bai > 0 && jiu > 0 && rescueAssessment.status === 'linked') { status = 'bai_you_jiu'; label = '败中有救应'; }
  else if (bai > 0 && jiu > 0) { status = 'undetermined'; label = '败与救应并见，关联待核'; }
  else if (bai > 0) { status = 'bai'; label = '格败'; }
  else { status = 'undetermined'; label = '未见明确成败条件'; }
  // Do not expose a positive/negative summary while an applicable incomplete
  // rule candidate could change it. Confirmed hits remain available as facts.
  if (blockingCandidates.length > 0 && formation?.status !== 'unformed') {
    status = 'undetermined';
    label = '有未完整规则候选，成败待核';
  } else if (cheng > 0 && pendingQualityCandidates.length > 0) {
    status = 'cheng_dai_ji_candidate';
    label = '格成，带忌候选待核';
  }

  const purity = judgePurity(pattern, facts);

  // Summarize the current executable index without implying that it exhausts
  // the classical literature. This lets downstream reports distinguish an
  // uncovered chart from a chart where a known indexed condition was checked.
  const applicableRules = checked.filter(item => item.applicable);
  const matchedRuleIds = new Set([
    ...Object.values(hits).flat().map(item => item.id),
    ...candidates.map(item => item.id),
  ]);
  const ruleCoverage = {
    scope: 'current_pattern_quality_index_only',
    totalIndexedRules: RULES.length,
    applicableRules: applicableRules.length,
    applicableByImplementation: Object.fromEntries(
      ['implemented', 'partial', 'candidate_only', 'unverified'].map(status => [
        status, applicableRules.filter(item => item.implementationStatus === status).length,
      ]),
    ),
    matchedRules: applicableRules.filter(item => matchedRuleIds.has(item.id)).length,
    unmatchedApplicableRuleIds: applicableRules
      .filter(item => !matchedRuleIds.has(item.id)).map(item => item.id),
    status: applicableRules.length === 0 ? 'no_applicable_rule_in_current_index'
      : matchedRuleIds.size === 0 ? 'no_condition_matched_in_current_index'
        : candidates.length > 0 ? 'candidate_conditions_present'
          : 'rule_conditions_matched',
    limitation: '本摘要只统计当前程序成败索引；索引外古籍规则未被穷尽。无命中不等于无格或无成败规则。',
  };

  // A rule evaluation records what the executable predicate actually checked.
  // An absent match does not prove that every clause in the cited text failed:
  // some predicates are intentionally partial and cannot identify the exact
  // missing classical condition yet.
  const ruleById = new Map(RULES.map(rule => [rule.id, rule]));
  const hitsById = new Map();
  const candidatesById = new Map();
  for (const hit of Object.values(hits).flat()) {
    if (!hitsById.has(hit.id)) hitsById.set(hit.id, []);
    hitsById.get(hit.id).push(hit);
  }
  for (const candidate of candidates) {
    if (!candidatesById.has(candidate.id)) candidatesById.set(candidate.id, []);
    candidatesById.get(candidate.id).push(candidate);
  }
  const ruleEvaluations = checked.filter(entry => entry.applicable).map(entry => {
    const rule = ruleById.get(entry.id);
    const matchingHits = hitsById.get(entry.id) ?? [];
    const matchingCandidates = candidatesById.get(entry.id) ?? [];
    const matches = [...matchingHits, ...matchingCandidates];
    const conditionFacts = matches.flatMap(item => item.verifiedSubconditions ?? [])
      .concat(entry.verifiedSubconditions ?? []);
    const conditionStatus = item => item.status ?? 'observed';
    return {
      id: entry.id,
      kind: entry.kind,
      patternFamilies: [...(rule?.patterns ?? [])],
      applicable: entry.applicable,
      status: entry.skipReason === 'main_pattern_god_absent' ? 'not_applicable_to_chart'
        : entry.hit ? 'condition_hit'
          : entry.candidate ? 'candidate'
            : entry.rejected ? 'rejected' : 'not_matched_by_current_predicate',
      implementationStatus: entry.implementationStatus,
      ruleNature: entry.ruleNature ?? rule?.ruleNature ?? 'classical_condition',
      source: rule?.source ?? S.successFailure,
      sourceReferences: rule?.sourceReferences ?? [],
      text: rule?.text ?? null,
      conditionFacts,
      unresolvedConditions: conditionFacts.filter(item => conditionStatus(item) === 'undetermined'),
      notMetConditions: conditionFacts.filter(item => conditionStatus(item) === 'absent'),
      evidence: matches.map(item => ({
        status: matchingHits.includes(item) ? 'condition_hit' : 'candidate',
        detail: item.detail,
        reason: item.reason ?? null,
        source: item.source,
        ...(item.failureCause ? { failureCause: item.failureCause,
          affectedTargets: item.affectedTargets ?? [] } : {}),
        ...(item.rescueCause ? { rescueCause: item.rescueCause,
          rescuedTargets: item.rescuedTargets ?? [] } : {}),
        ...(item.rescueRoutes ? { rescueRoutes: item.rescueRoutes } : {}),
      })),
      rescueLinks: rescueAssessment.matchedPairs
        .filter(pair => pair.failureId === entry.id || pair.rescueId === entry.id)
        .map(pair => ({ ...pair, actionVerified: rescueAssessment.verifiedPairs
          .some(verified => verified.failureId === pair.failureId
            && verified.rescueId === pair.rescueId
            && verified.routeId === pair.routeId
            && verified.cause === pair.cause
            && JSON.stringify(verified.targetKeys ?? []) === JSON.stringify(pair.targetKeys ?? [])) })),
      cautionLinks: cautionAssessment.matchedPairs
        .filter(pair => pair.failureId === entry.id || pair.rescueId === entry.id)
        .map(pair => ({ cautionId: pair.failureId, rescueId: pair.rescueId,
          cause: pair.cause ?? null, targetKeys: pair.targetKeys ?? [],
          actionVerified: cautionAssessment.verifiedPairs.some(verified =>
            verified.failureId === pair.failureId && verified.rescueId === pair.rescueId
            && verified.cause === pair.cause
            && JSON.stringify(verified.targetKeys ?? []) === JSON.stringify(pair.targetKeys ?? [])) })),
      reason: entry.detail ?? (entry.applicable && !entry.hit && !entry.candidate
        ? '当前程序谓词未命中；未逐项证明古籍原文的所有必要条件均不成立。' : null),
      conclusionEffect: entry.hit ? 'eligible_for_formation_resolution'
        : entry.candidate ? 'candidate_only' : 'none',
    };
  });

  const unformed = formation?.status === 'unformed';
  return {
    status: unformed ? 'unformed' : status,
    label: unformed ? '未成格' : label,
    pattern: pattern.name,
    counts: { cheng: unformed ? 0 : cheng, bai, ji, jiu },
    formation: formation ?? null,
    rescueAssessment,
    cautionAssessment,
    hits,
    candidates,
    pendingCandidates,
    purity,
    source: S.successFailure,
    quote: Q.successFailure,
    limitations: [
      '成败只按《论用神成败救应》所列条件逐条核对，未列入的条件不计。',
      '「位置妥贴」「权轻权重」等需人为权衡的条目，本版只标出事实，不给吉凶断语。',
    ],
    checked,
    ruleEvaluations,
    ruleCoverage,
    sequenceReview: reviewPatternSequence(facts, applicablePatternName),
    storehouseClashReview: reviewStorehouseClash(facts, relations),
    hurtOfficerCaution: (facts.visible ?? []).some(item => item.tenGod === '伤官') ? {
      ruleId: 'ZQ48-24', status: 'source_critique_applies',
      source: { book: '子平真诠', chapter: '论外格用舍',
        locator: 'knowledge/classics/sources/ziping-wz/chapter-048.txt:24',
        textLayer: '电子录文候选，正文与注文未校定',
        quote: '其于伤官伤尽，谓是伤尽，不宜一见官，必尽力以伤之……予用是术以历试，但有贫贱，并无富贵，未轻信也。' },
      visibleHurt: facts.visible.filter(item => item.tenGod === '伤官')
        .map(item => ({ stem: item.stem, position: item.key })),
      visibleOfficer: facts.visible.filter(item => item.tenGod === '正官')
        .map(item => ({ stem: item.stem, position: item.key })),
      decision: '不以“伤官伤尽”名目或见官与否直接判富贵；先按月令本格及具体成败救应条判断。',
    } : null,
  };
}

/**
 * Resolve final formation status from the pattern-specific classical 成败 rules.
 * Generic lack of a recognized local combination is never treated as 格败.
 */
export function finalizePatternFormation(provisional, quality) {
  const reasons = [];
  const counts = quality?.counts ?? {};
  const conflictResolved = resolvesProvisionalConflict(provisional, quality);
  const hasCheng = (counts.cheng ?? 0) > 0 || (conflictResolved && (quality?.hits?.成?.length ?? 0) > 0);
  const hasBai = (counts.bai ?? 0) > 0;
  const rescueAssessment = quality?.rescueAssessment
    ?? assessRescueLinks(quality?.hits?.败 ?? [], quality?.hits?.救应 ?? []);
  const hasRescue = rescueAssessment.status === 'linked';
  const partiallyRescued = !hasRescue && (rescueAssessment.verifiedPairs?.length ?? 0) > 0;
  const allCandidates = quality?.candidates ?? [];
  const hasNamedPattern = Boolean(provisional?.name ?? provisional?.pattern?.name
    ?? provisional?.useName ?? provisional?.pattern?.useName ?? quality?.pattern);
  const failureEvidence = (quality?.hits?.败?.length ?? 0) > 0
    || allCandidates.some(item => item.kind === '败');
  const unresolvedCandidates = allCandidates.filter(candidate => {
    if (resolvesCompetingFailure(candidate, quality?.hits?.成 ?? [])) return false;
    // An additional incomplete success route cannot refute a separately matched
    // explicit success clause. Keep the route visible, but do not let a
    // program-heuristic 成 candidate erase a source-matched 成 fact.
    if (candidate.kind === '成' && hasCheng) return false;
    // 成格条已明确成立时，带忌候选只影响纯度/层次，不反向否定“格成”。
    if (candidate.kind === '带忌' && hasCheng) return false;
    // An unverified rescue cannot block or resolve a chart by itself; it only
    // becomes outcome-relevant when a corresponding failure is also present.
    return candidate.kind !== '救应' || (failureEvidence && !hasRescue);
  });

  // A completed, explicit main-line conflict is an independent unformed result.
  // Partial article matches must not erase that documented conflict state.
  if (provisional?.status === 'unformed' && !conflictResolved) return provisional;

  // The selected natal pattern/use line is a prerequisite for applying its
  // 成败 clauses. A named month-base candidate (especially 四库未透或多透未择)
  // is not enough: retain clause matches as candidates, never finalize formed or
  // unformed against an unresolved pattern route.
  if (patternRouteUnresolved(provisional)) {
    const routeCandidates = allCandidates.map(item =>
      `${item.id}（${item.kind}候选）：${item.detail ?? item.text}`);
    return {
      ...(provisional ?? {}),
      status: 'undetermined',
      finalLabel: '取格主线未定，成败待核',
      evidenceType: 'pattern_route_unresolved',
      rescueAssessment,
      reasons: [
        ...(provisional?.reasons ?? []),
        ...routeCandidates,
        ...(quality?.hits?.成 ?? []).map(item => `格成条件事实：${item.detail}；因取格主线未定，不据此定格成。`),
        ...(quality?.hits?.败 ?? []).map(item => `格败条件事实：${item.detail}；因取格主线未定，不据此定格败。`),
      ].filter(Boolean),
      note: hasNamedPattern
        ? '月令本格或实际取用主线尚未确定；本格专条的匹配只能作为条件线索，待取格定线后再判断成败与救应。'
        : '取格尚未形成可命名格局；本格专条适用性未评，不得判成或判败。',
    };
  }

  // A success and a failure on distinct routes remain a main-line conflict,
  // even if a rescue is verified for the failure. Preserve incomplete clauses
  // in the same result instead of masking the conflict with a generic gap.
  if (hasCheng && hasBai) {
    return {
      ...(provisional ?? {}),
      status: 'undetermined',
      finalLabel: hasRescue ? '成败及救应并见，主次待核' : '成败条件并见，主次待核',
      evidenceType: 'competing_classical_rules',
      rescueAssessment,
      reasons: [
        ...(quality.hits?.成 ?? []).map(item => `成条命中：${item.detail}`),
        ...(quality.hits?.败 ?? []).map(item => `败条命中：${item.detail}`),
        ...(quality.hits?.救应 ?? []).map(item => `救应条件：${item.detail}`),
        ...(partiallyRescued ? [rescueAssessment.note] : []),
        ...allCandidates.map(item => `${item.id}（${item.kind}候选）：${item.reason ?? item.detail ?? item.text}`),
      ],
      note: '成败条文并见；即使败因已有救应，仍须核成格路线与败中有救路线的主次及是否属于同一作用链。',
    };
  }

  if (hasBai && partiallyRescued) {
    return {
      ...(provisional ?? {}), status: 'undetermined', finalLabel: '部分败因已有救应，整局成败待核',
      evidenceType: 'partial_rescue_coverage', rescueAssessment,
      reasons: [rescueAssessment.note,
        ...(quality.hits?.败 ?? []).map(item => `败因：${item.detail}`),
        ...unresolvedCandidates.map(item => `${item.id}（${item.kind}）：${item.detail ?? item.text}`)].filter(Boolean),
      note: '救应只作用于经核实的破因和柱位；其余败因未解或仍待核，不沿用已核局部救应作整局结论。',
    };
  }

  // Incomplete rule implementations cannot establish or negate a pattern.
  // Keep them provisional instead of letting partial code decide either side.
  if (unresolvedCandidates.length > 0) {
    return {
      ...(provisional ?? {}),
      status: 'undetermined',
      finalLabel: '存在未完整实现的规则候选，成败待核',
      evidenceType: 'partial_rule_coverage',
      rescueAssessment,
      reasons: [
        ...(provisional?.reasons ?? []),
        ...unresolvedCandidates.map(item => `${item.id}（${item.kind}）：${item.detail ?? item.text}；${item.reason}`),
        ...(rescueAssessment.status === 'candidate_linked' ? [rescueAssessment.note] : []),
      ].filter(Boolean),
      candidates: unresolvedCandidates,
      note: '命中条件尚未完整实现的规则只能保留为候选，不计成败；本格状态待核。',
    };
  }

  if (hasBai && !hasRescue && (counts.jiu ?? 0) === 0) {
    reasons.push(...(quality.hits?.败 ?? []).map(item => `败格条文命中：${item.detail}`));
    return {
      ...(provisional ?? {}),
      status: 'unformed',
      finalLabel: '格败',
      evidenceType: 'classical_failure_rule',
      reasons,
      note: '按本格对应的格败条文判定；局部关系不能替代本格专条。',
    };
  }

  if (hasBai && hasRescue) {
    reasons.push(...(quality.hits?.败 ?? []).map(item => `有败象：${item.detail}`));
    reasons.push(...(quality.hits?.救应 ?? []).map(item => `救应：${item.detail}`));
    return {
      ...(provisional ?? {}),
      status: 'rescued',
      finalLabel: '败中有救应',
      evidenceType: 'classical_rescue_rule',
      rescueAssessment,
      reasons,
      note: '成败与救应条文并见，按「败中有救应」单列，不压成单一高低结论。',
    };
  }

  if (hasBai && (counts.jiu ?? 0) > 0) {
    return {
      ...(provisional ?? {}),
      status: 'undetermined',
      finalLabel: rescueAssessment.status === 'candidate_linked'
        ? '败与对应救应候选并见，作用链待核'
        : '败与救应并见，关联待核',
      evidenceType: rescueAssessment.status === 'candidate_linked'
        ? 'candidate_rescue_link'
        : 'unverified_rescue_link',
      rescueAssessment,
      reasons: [
        ...(quality.hits?.败 ?? []).map(item => `败象：${item.detail}`),
        ...(quality.hits?.救应 ?? []).map(item => `救应候选：${item.detail}`),
      ],
      note: '盘中同时命中败条与救应条；尚无经来源核对的规则对应关系，不能据共现判为败中有救。',
    };
  }

  if (hasCheng && !hasBai) {
    reasons.push(...(quality.hits?.成 ?? []).map(item => `成格条文命中：${item.detail}`));
    const pendingQuality = allCandidates.filter(item => item.kind === '带忌');
    reasons.push(...pendingQuality.map(item => `带忌候选待核：${item.detail ?? item.text}`));
    return {
      ...(provisional ?? {}),
      status: 'formed',
      finalLabel: counts.ji > 0 ? '成而带忌' : pendingQuality.length > 0 ? '格成，带忌候选待核' : '格成',
      evidenceType: 'classical_success_rule',
      reasons,
      note: '命中本格对应的成格条文，格成与高低分开判断。',
    };
  }

  return {
    ...(provisional ?? {}),
    status: 'undetermined',
    finalLabel: '成败待定',
    evidenceType: 'insufficient_classical_rule_match',
    reasons: [
      ...(provisional?.reasons ?? []),
      '未命中本格专属成格条文；局部生克组合不能单独证明格成。',
      ...unresolvedCandidates.map(item => `程序口径候选（不作定论）：${item.text}；${item.reason}`),
    ].filter((item, index, all) => item && all.indexOf(item) === index),
    note: hasNamedPattern
      ? '本格已定，但当前收录的成败条文不足以作是/否判断；不得以局部组合或前置估计替代正面成格依据。'
      : '取格尚未形成可命名格局，当前不能判断适用哪些成败条文；不得将规则未评写成无格或格败。',
  };
}

/**
 * Evaluate only explicit rule-to-rule links reviewed against the cited text.
 * A rescue hit without `resolvesFailureIds` is evidence of a possible rescue,
 * not proof that it addresses a particular failure hit.
 */
export function assessRescueLinks(failures = [], rescues = [], { subjectLabel = '败条' } = {}) {
  const matchedPairs = [];
  const verifiedPairs = [];
  const matchedFailureIndexes = new Set();
  const verifiedFailureIndexes = new Set();
  const uncoveredTargetsByIndex = new Map();
  const failureActions = [];
  for (const [failureIndex, failure] of failures.entries()) {
    const matchedTargets = new Set();
    const verifiedTargets = new Set();
    let matchedUnscoped = false;
    let verifiedUnscoped = false;
    for (const rescue of rescues) {
      const linkedFromFailure = (failure.resolvableBy ?? []).includes(rescue.id);
      const linkedFromRescue = (rescue.resolvesFailureIds ?? []).includes(failure.id);
      if (!linkedFromFailure && !linkedFromRescue) continue;
      for (const route of rescue.rescueRoutes?.length ? rescue.rescueRoutes : [rescue]) {
        const causeScoped = Boolean(failure.failureCause || route.rescueCause || rescue.rescueCause);
        const rescueCause = route.rescueCause ?? rescue.rescueCause;
        if (causeScoped && (!failure.failureCause || failure.failureCause !== rescueCause)) continue;
        const affected = failure.affectedTargets ?? [];
        const rescued = route.rescuedTargets ?? rescue.rescuedTargets ?? [];
        const sharedTargets = affected.filter(target => rescued.includes(target));
        if (causeScoped && (!affected.length || !rescued.length || !sharedTargets.length)) continue;
        const pair = { failureId: failure.id, rescueId: rescue.id,
          ...(route !== rescue ? { routeId: route.id } : {}),
          ...(causeScoped ? { cause: failure.failureCause, targetKeys: sharedTargets } : {}) };
        matchedPairs.push(pair);
        if (causeScoped) sharedTargets.forEach(target => matchedTargets.add(target));
        else matchedUnscoped = true;
        if (failure.matchStatus === 'candidate' || rescue.matchStatus === 'candidate'
          || route.matchStatus === 'candidate' || route.actionVerified !== true
          || route.verifiedFailureId !== failure.id) continue;
        if (!causeScoped) {
          verifiedPairs.push(pair);
          verifiedUnscoped = true;
          continue;
        }
        if (route.verifiedCause !== failure.failureCause) continue;
        const confirmedTargets = sharedTargets.filter(target => (route.verifiedTargetKeys ?? []).includes(target));
        if (confirmedTargets.length > 0) {
          verifiedPairs.push({ ...pair, targetKeys: confirmedTargets });
          confirmedTargets.forEach(target => verifiedTargets.add(target));
        }
      }
    }
    const targets = failure.affectedTargets ?? [];
    const uncovered = targets.filter(target => !matchedTargets.has(target));
    if (targets.length) uncoveredTargetsByIndex.set(failureIndex, uncovered);
    if (targets.length ? uncovered.length === 0 : matchedUnscoped) matchedFailureIndexes.add(failureIndex);
    if (targets.length ? targets.every(target => verifiedTargets.has(target)) : verifiedUnscoped) {
      verifiedFailureIndexes.add(failureIndex);
    }
    failureActions.push({
      failureId: failure.id,
      cause: failure.failureCause ?? null,
      status: verifiedFailureIndexes.has(failureIndex) ? 'verified'
        : matchedFailureIndexes.has(failureIndex) ? 'candidate' : 'unmatched',
      verifiedTargets: targets.filter(target => verifiedTargets.has(target)),
      candidateTargets: targets.filter(target => matchedTargets.has(target) && !verifiedTargets.has(target)),
      unmatchedTargets: uncovered,
    });
  }
  const unmatchedFailures = failures.filter((item, index) => !matchedFailureIndexes.has(index));
  const unmatchedFailureIds = unmatchedFailures.map(item => item.id);
  const allFailuresLinked = failures.length > 0 && matchedFailureIndexes.size === failures.length;
  const allFailuresVerified = allFailuresLinked && verifiedFailureIndexes.size === failures.length;
  const outstanding = failureActions.filter(item => item.status !== 'verified');
  return {
    status: failures.length === 0 || rescues.length === 0
      ? 'not_applicable'
      : allFailuresVerified ? 'linked' : allFailuresLinked ? 'candidate_linked' : 'unlinked',
    matchedPairs,
    verifiedPairs,
    failureActions,
    outstandingFailures: outstanding,
    failureIds: failures.map(item => item.id),
    rescueIds: rescues.map(item => item.id),
    unmatchedFailureIds,
    unmatchedFailureCauses: failures.flatMap((item, index) => matchedFailureIndexes.has(index) ? [] : [{ id: item.id,
      cause: item.failureCause ?? null,
      targets: uncoveredTargetsByIndex.get(index) ?? item.affectedTargets ?? [] }]),
    unmatchedRescueIds: rescues.filter(item => !matchedPairs.some(pair => pair.rescueId === item.id)).map(item => item.id),
    note: failures.length === 0 || rescues.length === 0
      ? `当前没有${subjectLabel}与救应条同时命中。`
      : allFailuresVerified
        ? `所有${subjectLabel}均有逐条核验的救应作用链。`
        : verifiedPairs.length
          ? `已核实部分${subjectLabel}的救应，仍未解决或待核：${outstanding.map(item => item.failureId).join('、')}。`
          : allFailuresLinked
          ? `所有${subjectLabel}均有对应救应候选，但作用链尚未逐条核验。`
          : `未建立覆盖全部${subjectLabel}的、经来源核定的救应对应关系。`,
  };
}

// A matched clause is not necessarily a decisive clause. This annotation is
// applied only after the chart-level formation decision is known.
export function attachRuleEvaluationEffects(evaluations = [], formation = null) {
  const verifiedPairs = formation?.rescueAssessment?.verifiedPairs ?? [];
  return evaluations.map(entry => {
    const hit = entry.status === 'condition_hit';
    const contributes = hit && (
      (formation?.evidenceType === 'classical_success_rule' && entry.kind === '成')
      || (formation?.evidenceType === 'classical_failure_rule' && entry.kind === '败')
      || (formation?.evidenceType === 'classical_rescue_rule'
        && verifiedPairs.some(pair => entry.kind === '败' && pair.failureId === entry.id
          || entry.kind === '救应' && pair.rescueId === entry.id))
    );
    return {
      ...entry,
      finalEffect: contributes ? 'contributes_to_final_status' : 'not_decisive',
      finalEffectReason: contributes
        ? `本条已核条件参与「${formation.finalLabel}」结论；不代表单独决定格局高低。`
        : entry.status === 'candidate'
          ? '只列候选；未核条件不参与最终成败判定。'
          : formation?.status === 'undetermined'
            ? '整盘主线或必要条件未定，本条不单独决定最终状态。'
            : '本条未成为本次整盘成败结论的决定条件。',
    };
  });
}

// 由 facts 还原四柱，供外部直接调用时补算关系。
function factsToPillars(facts) {
  const keys = ['year', 'month', 'day', 'hour'];
  const out = {};
  for (const key of keys) {
    if (facts.stems[key] && facts.branches[key]) {
      out[key] = { stem: facts.stems[key], branch: facts.branches[key] };
    }
  }
  return out;
}
