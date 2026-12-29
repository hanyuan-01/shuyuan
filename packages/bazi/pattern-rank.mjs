// 格局高低。
// 依据：《子平真诠》〈论用神格局高低〉（chapter-013）原文一句：
//   「然其理之大纲，亦在有情无情、有力无力之间而已。」
// 本模块只判「有情／无情」「有力／无力」四类事实，据此给出原文所列的四级位置，
// 不折算分数、不作吉凶断语。与 pattern-quality.mjs（成败救应）分开：
// 成败问「格成立否」，高低问「既成之格，其气象厚薄如何」，两者不同轴。
import { PATTERN_SOURCES, hiddenFactsIntegrity } from './pattern.mjs';
import { growthStage } from './stem-branch.mjs';

const S = PATTERN_SOURCES.rank;
function hasCompleteHiddenTable(facts) {
  return hiddenFactsIntegrity(facts).complete;
}
const SOURCE = Object.freeze({
  xiangShen: PATTERN_SOURCES.xiangShen,
  successFailure: PATTERN_SOURCES.successFailure,
  yangRen: PATTERN_SOURCES.yangRen,
  wealth: { book: '子平真诠', chapter: '论财', url: new URL('../chapter-034/', PATTERN_SOURCES.rank.url).href },
  seal: { book: '子平真诠', chapter: '论印绶', url: new URL('../chapter-036/', PATTERN_SOURCES.rank.url).href },
  kill: { book: '子平真诠', chapter: '论偏官', url: new URL('../chapter-040/', PATTERN_SOURCES.rank.url).href },
  food: { book: '子平真诠', chapter: '论食神', url: new URL('../chapter-038/', PATTERN_SOURCES.rank.url).href },
  hurtingOfficer: { book: '子平真诠', chapter: '论伤官', url: new URL('../chapter-042/', PATTERN_SOURCES.rank.url).href },
});

const Q = {
  thesis: '八字既有用神，必有格局，有格局必有高低，财官印食煞伤劫刃，何格无贵？何格无贱？由极贵而至极贱，万有不齐，其变千状，岂可言传？然其理之大纲，亦在有情无情、有力无力之间而已。',
  qingGuanCai: '如正官佩印，不如透财，而四柱带伤，反推佩印。故甲透酉官，透丁合壬，是谓合伤存官，遂成贵格，以其有情也。',
  qingCaiJie: '财忌比劫，而与煞作合，劫反为用。故甲生辰月，透戊成格，遇乙为劫，逢庚为煞，二者相合，皆得其用，遂成贵格，亦以其有情也。',
  qingXiangGuanCai: '如官逢财生，则官为用，财为相；财旺生官，则财为用，官为相。',
  qingFoodWealth: '食神本属泄气，以其能生正财，所以喜之。故食神生财，美格也。',
  qingFormation: '何谓成？如官逢财印，又无刑冲破害，官格成也。……印轻逢煞，或官印双全……印格成也。食神生财，或食带煞而无财……食格成也。身强七煞逢制，煞格成也。伤官生财，或伤官佩印而伤官旺，印有根……伤官格成也。……阳刃用官煞带伤食，而重印以护之；建禄月劫用官，遇伤而伤被合，是谓之救应也。',
  qingHurtingWealth: '故有伤官用财者，盖伤不利于民，所以为凶，伤官生财，则以伤官为生官之具，转凶为吉，故最利。',
  qingHurtingSeal: '有伤官佩印者，印能制伤，所以为贵，反要伤官旺，身稍弱，始为秀气。',
  qingKillSealCaution: '透煞以生印，而又透财，以去印存煞。',
  qingYangRen: '阳刃用官，透刃不虑；阳刃露煞，透刃无成。盖官能制刃，透而不为害；刃能合煞，则有何功？',
  qingLuOfficerRescue: '若夫用官而孤官无辅，格局更小，难于取贵，若透伤食便不破格。然亦有官伤并透而贵者，何也？己酉 乙亥 壬戌 庚子，庚合乙而去伤存官，王总兵命也。',
  liShaShi: '身强煞露而食神又旺，如乙生酉月，辛金透，丁火刚，秋木盛，三者皆备，极等之贵，以其有力也。',
  liGuanCai: '官强财透，身逢禄刃，如丙生子月，癸水透，庚金露，而坐寅午，三者皆均，遂成大贵，亦以其有力也。',
  highest: '又有有情而兼有力，有力而兼有情者。如甲用酉官，壬合丁以清官，而壬水根深，是有情而兼有力者也。乙用酉煞，辛逢丁制，而辛之禄即丁之长生，同根月令，是有力而兼有情者也。是皆格之最高者也。',
  second: '如甲用酉官，透丁逢癸，癸克不如壬合，是有情而非情之至。乙逢酉逢煞，透丁以制，而或煞强而丁稍弱，丁旺而煞不昂，又或辛丁并旺而乙根不甚深，是有力而非力之全，格之高而次者也。',
  lowest: '至如印用七煞，本为贵格，而身强印旺，透煞孤贫，盖身旺不劳印生，印旺何劳煞助？偏之又偏，以其无情也。伤官佩印，本秀而贵，而身主甚旺，伤官甚浅，印又太重，不贵不秀，盖欲助身则身强，制伤则伤浅，要此重印何用？是亦无情也。又如煞强食旺而身无根，身强比重而财无气，或夭或贫，以其无力也。是皆格之低而无用者也。',
  caveat: '然其中高低之故，变化甚微，或一字而有千钧之力，或半字而败全局之美，随时观理，难以拟议，此特大略而已。',
};

// 格名 → 归并后的族名。原文以「财官印食煞伤劫刃」八类立论，
// 故正偏财、正偏印各归一类，阳刃与建禄月劫分列（原文八类中「刃」「劫」分举）。
function familyOf(name) {
  if (!name) return null;
  // Keep method labels (e.g. 杂气、会支) from hiding the actual 格神 family.
  // A bare “杂气格” still has no identified 用神 and must remain unclassified.
  const text = String(name)
    .replace(/[（(].*?[）)]/g, '')
    .replace(/^(?:月令)?杂气(?:会支)?/u, '')
    .replace(/^月令/u, '');
  if (text.startsWith('正官') || text === '官格') return '官';
  if (text.startsWith('正财') || text.startsWith('偏财') || text === '财格') return '财';
  if (text.startsWith('正印') || text.startsWith('偏印') || text === '印格') return '印';
  if (text.startsWith('食神') || text === '食格') return '食';
  if (text.startsWith('七杀') || text.startsWith('七煞') || text.startsWith('偏官') || text === '煞格' || text === '杀格') return '煞';
  if (text.startsWith('伤官') || text === '伤格') return '伤';
  if (text.startsWith('阳刃') || text.startsWith('羊刃') || text === '刃格') return '刃';
  if (text.startsWith('建禄') || text.startsWith('月劫') || text === '劫格' || text === '禄格') return '劫';
  return null;
}

function visibleFiveCombinePairs(facts, leftGods, rightGods) {
  const relationRows = Array.isArray(facts.relations) ? facts.relations : [];
  const visible = Array.isArray(facts.visible) ? facts.visible : [];
  const left = visible.filter(item => leftGods.includes(item.tenGod));
  const right = visible.filter(item => rightGods.includes(item.tenGod));
  const pairs = [];
  for (const a of left) for (const b of right) {
    if (a.key === b.key || !a.stem || !b.stem) continue;
    const pairKey = [...a.stem + b.stem].sort().join('');
    const relation = relationRows.find(item => item.type === '天干五合'
      && [...String(item.characters ?? '')].sort().join('') === pairKey);
    if (!relation) continue;
    const contested = relationRows.some(item => item.type === '争合妒合候选'
      && String(item.characters ?? '').includes(a.stem)
      && String(item.characters ?? '').includes(b.stem));
    pairs.push({ a, b, relation, contested });
  }
  return pairs;
}

function assessYouMonthShaShiExample(facts) {
  const monthDamaged = (facts.relations ?? []).some(item =>
    ['六冲', '相刑', '天克地冲', '三刑'].includes(item.type)
    && String(item.columns ?? '').includes('月柱'));
  const structureMatches = facts.dayStem === '乙'
    && facts.monthBranch === '酉'
    && facts.visible.some(item => item.stem === '辛' && item.tenGod === '七杀')
    && facts.visible.some(item => item.stem === '丁' && item.tenGod === '食神')
    && growthStage('辛', '酉') === '临官'
    && growthStage('丁', '酉') === '长生';
  return { structureMatches, monthDamaged };
}

// Detect the same chart-level competing lines used by judgeQing before any
// source-example branch can return early. This keeps favorable examples from
// hiding a contradictory visible or hidden route.
function knownQingCompetitors(facts, family) {
  const sees = (...names) => names.some(name => facts.visibleGods.has(name));
  const has = (...names) => names.some(name => facts.tenGods.has(name));
  const hidden = {
    官: sees('正财', '偏财') && has('七杀') && !sees('七杀')
      ? '官格财生线并见藏七杀；财是否兼滋杀须核位置与作用，暂列待定。'
      : sees('正印', '偏印') && has('伤官', '正财', '偏财')
        && ((has('伤官') && !sees('伤官')) || (has('正财', '偏财') && !sees('正财', '偏财')))
        ? `官格佩印线并见藏${has('伤官') && !sees('伤官') ? '伤官' : '财'}；是否损官/损印及印能否护官未核，暂列待定。` : null,
    财: sees('正官') && has('七杀', '伤官')
      && ((has('七杀') && !sees('七杀')) || (has('伤官') && !sees('伤官')))
      ? `财格生官线并见藏${has('七杀') && !sees('七杀') ? '七杀' : '伤官'}；官杀去留或伤官损官未核，暂列待定。` : null,
    食: sees('正财', '偏财')
      && ((has('七杀') && !sees('七杀')) || (has('偏印') && !sees('偏印')))
      ? `食神生财线并见藏${has('七杀') && !sees('七杀') ? '七杀' : '偏印'}；相制关系未核，暂不定有情。` : null,
    煞: sees('食神') && has('正印', '偏印', '正财', '偏财')
      && ((has('正印', '偏印') && !sees('正印', '偏印')) || (has('正财', '偏财') && !sees('正财', '偏财')))
      ? `七杀食制线并见藏${has('正印', '偏印') && !sees('正印', '偏印') ? '印' : '财'}；印是否夺食或财是否滋杀、制化主次未核，暂列待定。`
      : sees('正印', '偏印') && has('食神') && !sees('食神')
        ? '七杀印化线并见藏食神；食制与印化的作用主次未核，暂不定有情。' : null,
    印: sees('正官') && has('伤官') && !sees('伤官')
      ? '印格官印线并见藏伤官；伤官是否损官、印能否护官未核，暂不定有情。' : null,
  }[family];
  const visible = {
    官: sees('正官') && sees('七杀')
      ? '正官格又透七杀：官杀并见，格神与相神的主次待核。'
      : sees('七杀') && sees('正财', '偏财')
        ? '正官格透七杀又透财：财可能兼生七杀，官格财生与杀势加重并见，主次待核。'
        : sees('正财', '偏财') && sees('伤官')
          ? '正官格同时透财与伤官：财生官和伤官损官两线并见，需核印是否实际护官及各神位置。' : null,
    财: sees('正官') && sees('伤官')
      ? '财格同时透正官与伤官：财生官与伤官损官两线并见，不能仅据财生官判有情。' : null,
    食: sees('正财', '偏财') && sees('七杀')
      ? '食神格同时透财与煞：食神生财、财滋煞与食神制煞并见，主线待核。'
      : sees('正财', '偏财') && has('七杀')
        ? `食神格透财而七杀${sees('七杀') ? '亦透' : '藏见'}：食神生财与财滋煞/食制煞关系可能并线，主次待核。`
        : sees('正财', '偏财') && has('偏印')
          ? `食神格透财又见偏印（${sees('偏印') ? '透干' : '藏干'}）：生财与枭印夺食两线并见待核，不能只据透财判有情。` : null,
    煞: sees('正官') && has('七杀')
      ? '七杀格见正官：官杀混杂，需核去留与制化，不以单一食制或印化线定级。'
      : sees('食神') && sees('正财', '偏财')
        ? '七杀格同时透财与食神：财滋七杀与食神制杀两线并见，主次及财是否助杀待核。'
        : sees('食神') && sees('正印', '偏印')
          ? '七杀格同时透食神与印：食制与印化两线并见，需核制化主次及印是否夺食。' : null,
    印: sees('正官') && (sees('食神', '伤官') || sees('正财', '偏财'))
      ? `印格透官虽有官印相生线，但同时透${sees('食神', '伤官') ? '食伤，见食伤制官线' : '财，见财损印线'}；须核各神是否实际作用及主次，不能仅凭官印同透定有情。`
      : sees('七杀') && sees('正财', '偏财')
        ? '印格杀印相生线又透财；财去印存杀的作用与主次须结合原局核定。' : null,
    刃: sees('正官') && sees('七杀')
      ? '阳刃格同时透正官与七杀：官杀并见，制刃主线及去留未定。' : null,
    劫: sees('正官') && sees('七杀')
      ? '建禄/月劫格同时透正官与七杀：官杀并见，制劫主线及去留未定。' : null,
    伤: sees('正财', '偏财') && sees('正印', '偏印')
      ? '伤官格同时透财与印：伤官生财与佩印制伤两线并见，需核位置及作用主次。' : null,
  }[family];
  return [...new Set([hidden, visible].filter(Boolean))];
}

function qingExposureCandidate(facts, leftGods, rightGods, relationship, quote, source) {
  const has = gods => gods.some(god => facts.tenGods.has(god));
  const sees = gods => gods.some(god => facts.visibleGods.has(god));
  if (!has(leftGods) || !has(rightGods) || (sees(leftGods) && sees(rightGods))) return null;
  const side = (label, gods) => {
    if (sees(gods)) return `${label}透干`;
    const hidden = Object.entries(facts.hidden ?? {}).flatMap(([column, items]) =>
      (items ?? []).filter(item => gods.includes(item.tenGod))
        .map(item => `${({ year: '年支', month: '月支', day: '日支', hour: '时支' })[column] ?? column}藏${item.stem}${item.tenGod}`));
    return hidden.length ? `${label}仅藏支（${hidden.join('、')}）` : `${label}透藏位置待核`;
  };
  return {
    status: 'candidate',
    relationship: relationship.name,
    partnerGods: [...rightGods],
    detail: `${side(relationship.leftLabel, leftGods)}，${side(relationship.rightLabel, rightGods)}；虽有${relationship.name}结构线索，但原文所据透干关系并未同时确认，不能按已成立的有情评定。`,
    quote,
    source,
  };
}

// 「有情」：格神与相神顺而相成，逐格对应原文所列。
// 每条返回 {detail, quote} 或 null。
function judgeQing(facts, family, pattern = null) {
  const sees = (...names) => names.some(name => facts.visibleGods.has(name));
  const has = (...names) => names.some(name => facts.tenGods.has(name));
  const hiddenTableAvailable = hasCompleteHiddenTable(facts);
  const hiddenGodUnknown = (counterpart, relation) => ({
    status: 'undetermined',
    detail: `已见${relation}透干，但藏干表未提供，不能确认盘中是否有${counterpart}；格名不补造该事实。`,
    quote: Q.thesis,
    source: S,
  });
  const preemptiveCompetitors = knownQingCompetitors(facts, family);
  const familyMain = {
    官: { gods: ['正官'], label: '正官', related: ['正财', '偏财', '正印', '偏印', '伤官'] },
    财: { gods: ['正财', '偏财'], label: '财星', related: ['正官', '食神', '劫财', '七杀'] },
    印: { gods: ['正印', '偏印'], label: '印星', related: ['正官', '七杀', '正财', '偏财'] },
    食: { gods: ['食神'], label: '食神', related: ['正财', '偏财', '七杀', '正印', '偏印'] },
    煞: { gods: ['七杀'], label: '七杀', related: ['食神', '正印', '偏印', '正财', '偏财'] },
    伤: { gods: ['伤官'], label: '伤官', related: ['正财', '偏财', '正印', '偏印'] },
  }[family];
  if (familyMain && !has(...familyMain.gods)) {
    const visibleRelated = familyMain.related.find(god => sees(god));
    if (visibleRelated && !hiddenTableAvailable) {
      return hiddenGodUnknown(familyMain.label, visibleRelated);
    }
    return null;
  }

  // A confirmed, unique §10/§46 route may resolve the otherwise merely
  // candidate “刃劫见财与食伤” relation. Keep this narrowly tied to the
  // explicit success-rule evidence carried from the formation stage.
  const luJieRoute = pattern?.rankUseResolution;
  if (family === '劫' && luJieRoute?.id === 'lu-jie-use-wealth-with-food'
    && luJieRoute.sourceRuleId === 'cheng-lu-cai-shi-shang'
    && ['正财', '偏财'].includes(luJieRoute.useGod)
    && ['食神', '伤官'].includes(luJieRoute.partnerGods?.[0])) {
    return {
      status: 'assessed',
      relationship: '禄劫用财、食伤转劫生财',
      partnerGods: [...luJieRoute.partnerGods],
      detail: `${luJieRoute.detail}；该条明确的食伤生财路线可作为禄劫用财的有情关系依据；只限此条唯一命中与唯一取用组合，不外推到其他禄劫盘。`,
      quote: luJieRoute.quote,
      source: luJieRoute.source ?? S,
      evidenceRuleId: luJieRoute.sourceRuleId,
    };
  }

  // 第十三篇直接举的两种“合而有情”不应遗漏，也不能退化为十神共现：
  // 官格须见伤官与印透干五合；财格须见劫财与七杀透干五合。
  const explicitCombine = family === '官'
    ? visibleFiveCombinePairs(facts, ['伤官'], ['正印', '偏印'])
    : family === '财'
      ? visibleFiveCombinePairs(facts, ['劫财'], ['七杀'])
      : [];
  if (explicitCombine.length) {
    const positionName = key => ({ year: '年柱', month: '月柱', day: '日柱', hour: '时柱' })[key] ?? key;
    const pairs = explicitCombine.map(({ a, b, relation, contested }) =>
      `${a.stem}${a.tenGod}（${positionName(a.key)}）与${b.stem}${b.tenGod}（${positionName(b.key)}）${contested ? '有争合候选' : '见五合关系'}${relation.label ? `，${relation.label}` : ''}`);
    const exactGuanHighestExample = family === '官'
      && facts.dayStem === '甲'
      && facts.monthBranch === '酉'
      && explicitCombine.some(({ a, b }) =>
        a.stem === '丁' && a.tenGod === '伤官' && b.stem === '壬' && b.tenGod === '偏印'
        || b.stem === '丁' && b.tenGod === '伤官' && a.stem === '壬' && a.tenGod === '偏印');
    const renRoots = exactGuanHighestExample
      ? Object.entries(facts.hidden ?? {}).flatMap(([column, items]) =>
        (items ?? []).filter(item => item.stem === '壬').map(() =>
          `${({ year: '年支', month: '月支', day: '日支', hour: '时支' })[column] ?? column}藏壬`))
      : [];
    const competingNote = preemptiveCompetitors.length
      ? `；另见竞争线索：${preemptiveCompetitors.join('；')}` : '';
    const detail = family === '官'
      ? exactGuanHighestExample
        ? `甲日酉月见丁伤官、壬偏印透干五合（${pairs.join('；')}），构成第十三篇“甲用酉官，壬合丁以清官”最高例的结构类比；壬水根气位置：${renRoots.length ? renRoots.join('、') : Object.hasOwn(facts, 'hidden') ? '未见壬水同干藏根' : '藏干资料未提供'}。原文“壬水根深”没有统一量化标准；合伤存官是否实际成立、壬根是否可称深及是否受争合影响仍待核，故仅列最高例候选。${competingNote}`
        : `官格出现原文所举“透丁合壬、合伤存官”例式的结构类比：${pairs.join('；')}。五合只作关系事实，是否实际合伤存官及是否受争合影响仍须核验。${competingNote}`
      : `财格出现原文所举“劫与煞作合、劫反为用”例式的结构类比：${pairs.join('；')}。五合只作关系事实，是否实际去劫存财及是否受争合影响仍须核验。${competingNote}`;
    return {
      status: explicitCombine.some(item => item.contested) || preemptiveCompetitors.length ? 'undetermined' : 'candidate',
      relationship: family === '官' ? '合伤存官' : '劫煞相合',
      partnerGods: explicitCombine.map(item => item.a.tenGod === '伤官' || item.a.tenGod === '劫财'
        ? item.b.tenGod : item.a.tenGod),
      detail,
      ...(exactGuanHighestExample ? { exampleLevel: 'highest_candidate', rootEvidence: renRoots } : {}),
      quote: exactGuanHighestExample ? Q.highest : family === '官' ? Q.qingGuanCai : Q.qingCaiJie,
      source: S,
    };
  }

  const youMonthShaShiExample = family === '煞'
    ? assessYouMonthShaShiExample(facts)
    : { structureMatches: false, monthDamaged: false };
  const exactYouMonthShaShiExample = youMonthShaShiExample.structureMatches
    && !youMonthShaShiExample.monthDamaged;

  // 第十三篇明举「甲用酉官，透丁逢癸」为「有情而非情之至」。
  // 这是一个受限例式：只识别甲日、酉月、丁伤官与癸正印均透；不把
  // 「伤官+印」泛化到其他日主/月令，也不把此例扩成所有官格的规则。
  // 若壬偏印也透，前面的丁壬五合例优先作为另一项待核结构候选处理。
  const exactGuanSecondExample = family === '官'
    && facts.dayStem === '甲'
    && facts.monthBranch === '酉'
    && facts.visible.some(item => item.stem === '丁' && item.tenGod === '伤官')
    && facts.visible.some(item => item.stem === '癸' && item.tenGod === '正印')
    && !facts.visible.some(item => item.stem === '壬' && item.tenGod === '偏印');
  if (exactGuanSecondExample && preemptiveCompetitors.length === 0) {
    return {
      status: 'assessed',
      relationship: '官格透丁逢癸',
      partnerGods: ['正印'],
      weaker: true,
      exampleTier: 'second',
      detail: '命盘符合第十三篇所举「甲用酉官，透丁逢癸」例式；原文以癸克丁不如壬合丁，列为有情而非情之至，作为次等有情依据。',
      quote: Q.second,
      source: S,
    };
  }

  // A hidden opposing star is not equivalent to a visible competing line, but
  // it must prevent a visible pairing from being promoted straight to "qing".
  // Keep the rank undetermined until its actual role and force are judged.

  if (preemptiveCompetitors.length) {
    return {
      status: 'undetermined',
      detail: youMonthShaShiExample.structureMatches
        ? `符合第十三篇乙日酉月辛杀丁制的最高例式骨架；${youMonthShaShiExample.monthDamaged ? '月柱又见冲刑，' : ''}${preemptiveCompetitors.join('；')}，仍须核实这些关系是否实际改变制化主线。`
        : preemptiveCompetitors.join('；'),
      quote: youMonthShaShiExample.structureMatches
        ? Q.highest
        : family === '官' && sees('正印', '偏印') && has('伤官')
        ? Q.qingGuanCai
        : Q.qingFormation,
      source: youMonthShaShiExample.structureMatches
        ? S
        : family === '官' && sees('正印', '偏印') && has('伤官')
        ? S
        : SOURCE.successFailure,
    };
  }

  // A single favorable pairing is not enough when the same chart exposes a
  // competing route that can break it. Preserve the source's unresolved
  // weighing instead of letting switch order select a main line.


  if (youMonthShaShiExample.structureMatches && youMonthShaShiExample.monthDamaged) {
    return {
      status: 'undetermined',
      detail: '符合第十三篇乙日酉月辛杀丁制的最高例式骨架，但月柱另见刑冲；须先核该关系是否损及格神或制神，不能直接套最高。',
      quote: Q.highest,
      source: S,
    };
  }

  // 第十三篇最高例：「乙用酉煞，辛逢丁制，而辛之禄即丁之长生，同根月令」。
  // 只按此明确列出的日干、月支、透干与十二长生结构识别，不推广为通用制杀高格。
  if (exactYouMonthShaShiExample) {
    return {
      status: 'assessed',
      exampleLevel: 'highest_candidate',
      detail: '符合第十三篇乙日酉月辛杀丁制的有情例式骨架：辛七杀、丁食神均透，辛临官与丁长生同在酉月。原文把“有力而兼有情”列为最高；三项有力事实须另行核验，结构对应本身不等于最高已成立。',
      quote: Q.highest,
      source: S,
    };
  }

  switch (family) {
    case '官':
      // 第十三篇另举“丙生子月，癸透、庚露，坐寅午”作有力最高例。
      // 只在原文点名的干支骨架齐全时开放例式核验；“官强、三者皆均”
      // 仍须由下方有力三项事实复核，不能仅凭这些字样直接定最高。
      if (facts.dayStem === '丙' && facts.monthBranch === '子'
        && facts.visible.some(item => item.stem === '癸' && item.tenGod === '正官')
        && facts.visible.some(item => item.stem === '庚' && item.tenGod === '偏财')
        && Object.values(facts.branches ?? {}).includes('寅')
        && Object.values(facts.branches ?? {}).includes('午')) {
        return {
          status: 'assessed',
          relationship: '官强财透、身逢禄刃（第十三篇原例结构）',
          partnerGods: ['偏财'],
          exampleLevel: 'highest_candidate',
          detail: '命盘符合第十三篇“丙生子月，癸水透，庚金露，而坐寅午”有力最高例的干支骨架；“官强”“三者皆均”仍须核查格神、相神、日主三项位置事实，骨架吻合本身不等于最高已成立。',
          quote: Q.liGuanCai,
          source: S,
          evidenceRuleId: 'rank-example-guan-wealth-luren',
        };
      }
      if (sees('正财', '偏财') && !has('正官') && !hiddenTableAvailable) {
        return hiddenGodUnknown('正官', '财星');
      }
      if (sees('正印', '偏印') && !has('正官') && !hiddenTableAvailable) {
        return hiddenGodUnknown('正官', '印星');
      }
      if (has('正官') && has('正财', '偏财') && sees('正财', '偏财')) {
        const exposure = qingExposureCandidate(facts, ['正官'], ['正财', '偏财'],
          { leftLabel: '正官', rightLabel: '财星', name: '官逢财生' }, Q.qingXiangGuanCai, SOURCE.xiangShen);
        if (exposure) return exposure;
        return { relationship: '官逢财生', partnerGods: ['正财', '偏财'], detail: '官逢财生，财为相而官为用，顺而相成。', quote: Q.qingXiangGuanCai, source: SOURCE.xiangShen };
      }
      if (has('正官') && has('正印', '偏印') && sees('正印', '偏印') && !sees('伤官')) {
        const exposure = qingExposureCandidate(facts, ['正官'], ['正印', '偏印'],
          { leftLabel: '正官', rightLabel: '印星', name: '官佩印' }, Q.qingGuanCai, S);
        if (exposure) return exposure;
        // 原文：「正官佩印，不如透财」——佩印有情，但次于透财，故另标等第。
        return {
          relationship: '官佩印', partnerGods: ['正印', '偏印'],
          detail: '官佩印而未见伤官，印制伤以护官，亦为有情；原文谓「正官佩印，不如透财」，故其情次于财生。',
          quote: Q.qingGuanCai,
          source: S,
          weaker: true,
          comparativeAssessment: {
            id: 'guan-seal-vs-wealth',
            status: 'source_stated_relative_order',
            lowerRoute: '官佩印',
            comparatorRoute: '官逢财生',
            direction: '官佩印之情次于透财生官',
            sourceQuote: '正官佩印，不如透财',
            absoluteLevel: null,
            limitation: '这是两种有情路线的相对次序，不等同于全局低格；仍须独立评有力、格局成败及带忌影响。',
          },
        };
      }
      return null;
    case '财':
      if (sees('正官') && !has('正财', '偏财') && !hiddenTableAvailable) {
        return hiddenGodUnknown('财星', '正官');
      }
      if (sees('食神') && !has('正财', '偏财') && !hiddenTableAvailable) {
        return hiddenGodUnknown('财星', '食神');
      }
      if (has('正财', '偏财') && has('正官') && sees('正官')) {
        const exposure = qingExposureCandidate(facts, ['正财', '偏财'], ['正官'],
          { leftLabel: '财星', rightLabel: '正官', name: '财旺生官' }, Q.qingXiangGuanCai, SOURCE.xiangShen);
        if (exposure) return exposure;
        return { relationship: '财旺生官', partnerGods: ['正官'], detail: '财旺生官，官为相而财为用，顺而相成。', quote: Q.qingXiangGuanCai, source: SOURCE.xiangShen };
      }
      if (has('正财', '偏财') && has('食神') && sees('食神')) {
        const exposure = qingExposureCandidate(facts, ['正财', '偏财'], ['食神'],
          { leftLabel: '财星', rightLabel: '食神', name: '食神生财' }, Q.qingFoodWealth, SOURCE.food);
        if (exposure) return exposure;
        return { relationship: '食神生财', partnerGods: ['食神'], detail: '食神生财，食为相而财为用，顺而相成。', quote: Q.qingFoodWealth, source: SOURCE.food };
      }
      return null;
    case '印':
      if (sees('七杀') && sees('正印', '偏印')) return {
        status: 'assessed',
        relationship: '印用七煞', partnerGods: ['七杀'],
        detail: '七杀与印星均透，按十神生克关系构成“印用七煞”生印路线；第十三篇称其“本为贵格”，但同篇明确身强印旺透煞可反成无情低格，故须另核身印轻重与财星作用。',
        quote: Q.lowest, source: S,
      };
      if (sees('正官') && sees('正印', '偏印')) return {
        status: 'assessed',
        relationship: '官印相生', partnerGods: ['正官'],
        detail: '正官与印星均透，官生印的有情关系可见；财损印、伤损官等竞争线由其他事实继续核验。',
        quote: Q.qingFormation, source: SOURCE.successFailure,
      };
      return null;
    case '食':
      if (has('食神') && has('正财', '偏财')) {
        const exposure = qingExposureCandidate(facts, ['食神'], ['正财', '偏财'],
          { leftLabel: '食神', rightLabel: '财星', name: '食神生财' }, Q.qingFoodWealth, SOURCE.food);
        if (exposure) return exposure;
        return { status: 'assessed', relationship: '食神生财', partnerGods: ['正财', '偏财'], detail: '食神与财星均透，食神生财的有情关系可见；财与食神力量、位置是否妥帖另行评定。', quote: Q.qingFoodWealth, source: SOURCE.food };
      }
      if (has('七杀') && has('食神')) {
        const exposure = qingExposureCandidate(facts, ['七杀'], ['食神'],
          { leftLabel: '七杀', rightLabel: '食神', name: '食神制杀' }, Q.qingFormation, SOURCE.successFailure);
        if (exposure) return exposure;
        return { status: 'assessed', relationship: '食神制杀', partnerGods: ['食神'], detail: '七杀与食神均透，食神制煞的有情关系可见；制化是否有力由有力项另判。', quote: Q.qingFormation, source: SOURCE.successFailure };
      }
      return null;
    case '煞':
      if (has('七杀') && has('食神')) {
        const exposure = qingExposureCandidate(facts, ['七杀'], ['食神'],
          { leftLabel: '七杀', rightLabel: '食神', name: '食神制杀' }, Q.qingFormation, SOURCE.successFailure);
        if (exposure) return exposure;
        return { status: 'assessed', relationship: '食神制杀', partnerGods: ['食神'], detail: '七杀与食神均透，食神制煞的有情关系可见；制化是否有力由有力项另判。', quote: Q.qingFormation, source: SOURCE.successFailure };
      }
      if (sees('正印', '偏印') && !sees('正财', '偏财')) return {
        status: 'assessed',
        relationship: '七杀生印', partnerGods: ['正印', '偏印'],
        detail: '七杀与印星均透，七杀生印的有情关系成立；格神与日主的力量另行评定。',
        quote: Q.qingKillSealCaution, source: SOURCE.successFailure,
      };
      return null;
    case '伤':
      if (has('伤官') && has('正财', '偏财')) {
        const exposure = qingExposureCandidate(facts, ['伤官'], ['正财', '偏财'],
          { leftLabel: '伤官', rightLabel: '财星', name: '伤官生财' }, Q.qingHurtingWealth, SOURCE.hurtingOfficer);
        if (exposure) return exposure;
        return { status: 'assessed', relationship: '伤官生财', partnerGods: ['正财', '偏财'], detail: '伤官与财星均透，伤官生财的关系可见；日主承载力另由有力项判定。', quote: Q.qingHurtingWealth, source: SOURCE.hurtingOfficer };
      }
      if (sees('伤官') && sees('正印', '偏印')) return { status: 'assessed', relationship: '伤官佩印', partnerGods: ['正印', '偏印'], detail: '伤官与印星均透，构成伤官佩印、印制伤的关系；伤旺、印根与日主强弱另由有力项判定。', quote: Q.qingHurtingSeal, source: SOURCE.hurtingOfficer };
      return null;
    case '刃': {
      // 《论阳刃》对刃用官与刃露煞有明确分判，不能把阳刃一概
      // 收在“刃劫只列候选”。官杀同见已由前置冲突闸门拦截；
      // 此处只认月令阳刃事实和透干作用，藏见不冒充实际制刃。
      if (facts.yangRenMonth !== true) return null;
      const officerVisible = sees('正官');
      const shaVisible = sees('七杀');
      if (!officerVisible && !shaVisible) return null;
      const visibleBlade = facts.visible.filter(item => item.tenGod === '劫财');
      const shaBladeCombines = shaVisible && visibleBlade.length
        ? visibleFiveCombinePairs(facts, ['劫财'], ['七杀']) : [];
      if (shaBladeCombines.length) {
        const pairs = shaBladeCombines.map(({ a, b, contested }) =>
          `${a.stem}劫财${contested ? '有争合候选' : ''}与${b.stem}七杀五合`);
        return {
          status: 'undetermined', relationship: '露刃合杀，制刃作用待核', partnerGods: ['七杀'],
          detail: `阳刃月透七杀又见劫财透干（${pairs.join('、')}）；第44篇丙午透壬又露丁、丁壬相合的例子称七杀制刃无功。此盘只确认透干五合关系，是否实际“贪合忘克”仍须按作用与位置核验，不据此判格败或低格。`,
          quote: Q.qingYangRen, source: SOURCE.yangRen,
        };
      }
      if (officerVisible) {
        const visibleHarm = facts.visible.filter(item => ['伤官', '食神'].includes(item.tenGod));
        if (visibleHarm.length) return {
          status: 'undetermined', relationship: '阳刃用官，官制刃线受食伤竞争', partnerGods: ['正官'],
          detail: `阳刃月透正官，但另见食伤透干（${visibleHarm.map(item => `${item.stem}${item.tenGod}`).join('、')}）；第44篇指出官能制刃，当前须核食伤是否损官，不能仅凭官刃同见判定有情。`,
          quote: Q.qingYangRen, source: SOURCE.yangRen,
        };
        return {
          status: 'assessed', relationship: '阳刃用官', partnerGods: ['正官'],
          detail: '月令为阳刃，正官透干制刃；按第44篇“阳刃用官，透刃不虑”“官能制刃”识别有情路线。官根深浅另列位置事实，格局成败与全局高低仍分别判断。',
          quote: Q.qingYangRen, source: SOURCE.yangRen,
        };
      }
      if (shaVisible) {
        return {
          status: 'assessed', relationship: '阳刃用七杀制刃', partnerGods: ['七杀'],
          detail: '月令为阳刃，七杀透干；按第44篇“刃宜伏制，官煞皆宜”及“七煞制刃”识别制刃关系。透劫合杀的明见结构已另行拦截；根深浅、制化有力与成败仍须分别判断。',
          quote: Q.qingYangRen, source: SOURCE.yangRen,
        };
      }
      return null;
    }
    case '劫': {
      // 《子平真诠》“建禄月劫用官，遇伤而伤被合”专门列出救应。
      // 只识别盘面实际出现的伤官透干五合关系；关系事实本身不等于
      // “去伤存官”已生效，因此保留候选，不据此直接判成格或定高低。
      const luOfficerRescue = sees('正官') && sees('伤官')
        ? visibleFiveCombinePairs(facts, ['伤官'], [
          '比肩', '劫财', '食神', '伤官', '正财', '偏财', '正官', '七杀', '正印', '偏印',
        ]).filter(({ a, b }) => a.tenGod === '伤官' || b.tenGod === '伤官')
        : [];
      if (luOfficerRescue.length) {
        const columns = { year: '年干', month: '月干', day: '日干', hour: '时干' };
        const pairText = luOfficerRescue.map(({ a, b, relation, contested }) =>
          `${a.stem}${a.tenGod}（${columns[a.key] ?? a.key}）与${b.stem}${b.tenGod}（${columns[b.key] ?? b.key}）${contested ? '有争合候选' : '见五合'}${relation.label ? `（${relation.label}）` : ''}`
        ).join('；');
        return {
          status: luOfficerRescue.some(item => item.contested) ? 'undetermined' : 'candidate',
          relationship: '禄劫用官，合伤存官',
          partnerGods: ['正官'],
          detail: `建禄/月劫用官路线中，正官与伤官透干；实见伤官五合关系：${pairText}。这对应第46篇“官伤并透”王总兵例式，但合是否实际去伤存官、是否另有破格因素，仍须结合全局作用与成败专条核定。`,
          quote: Q.qingLuOfficerRescue,
          source: PATTERN_SOURCES.luMonth,
        };
      }
      if (sees('正官', '七杀') && sees('正财', '偏财', '正印', '偏印')) {
        return { detail: '刃劫格见官煞并见财印，只能列为制化/生扶候选；当前资料不足以由同见推定作用链已成。', quote: Q.qingFormation, source: SOURCE.successFailure, status: 'candidate' };
      }
      if (sees('正官', '七杀')) return { detail: '刃劫见官煞，只列制刃候选；官杀去留、根气及制刃作用须依本格专篇核定。', quote: Q.qingFormation, source: SOURCE.successFailure, status: 'candidate' };
      if (sees('正财', '偏财') && has('食神', '伤官')) {
        return { detail: '刃劫见财与食伤，只列化劫生财候选；须核食伤是否实际转劫生财。', quote: Q.qingFormation, source: SOURCE.successFailure, status: 'candidate' };
      }
      return null;
    }
    default:
      return null;
  }
}

// 「无情」：格神与另一透干之神两不相谋，或生扶过头而成偏。
function judgeWuQing(facts, family, strength) {
  const sees = (...names) => names.some(name => facts.visibleGods.has(name));
  const has = (...names) => names.some(name => facts.tenGods.has(name));
  const isStrong = strength?.status === 'strong';

  if (family === '印' && sees('七杀') && has('正印', '偏印') && isStrong) {
    return {
      status: 'candidate',
      detail: '印格见七杀且旺衰程序判身强，接近原文“身强印旺、透煞”低格例；但“印旺”没有可靠古法量化判据，不能据身强一项直接定低。',
      quote: Q.lowest,
    };
  }
  if (family === '伤' && sees('正印', '偏印') && isStrong) {
    if (sees('伤官')) return null;
    const hiddenTableAvailable = hasCompleteHiddenTable(facts);
    const hiddenHurt = Object.entries(facts.hidden ?? {}).flatMap(([column, items]) =>
      (items ?? []).filter(item => item.tenGod === '伤官')
        .map(item => ({ ...item, column })));
    if (hiddenHurt.length) {
      return {
        status: 'candidate',
        detail: `伤官佩印线中身主被程序标强，印透而伤官仅藏支（${hiddenHurt.map(item => `${({ year: '年支', month: '月支', day: '日支', hour: '时支' })[item.column] ?? item.column}${facts.branches?.[item.column] ?? ''}藏${item.stem}`).join('、')}）；仅藏不透不能证明原文“伤官甚浅”，伤官、印星轻重仍须复核。`,
        quote: Q.lowest,
      };
    }
    if (!hiddenTableAvailable) return {
      status: 'undetermined',
      detail: '伤官佩印线中身主被程序标强、印透且未见伤官透干；但未提供完整藏干表，不能确认盘中是否有藏伤官，故不判“伤官甚浅”。',
      quote: Q.lowest,
    };
  }
  return null;
}

// 根气按本项目旺衰模块既定定义判定：支藏干与天干同五行即通根；
// 另保留“同干/同五行异干”细节，供判断根气深浅，不把二者混成同一层次。
function assessStemRoot(facts, stem) {
  if (!stem) return { status: 'absent', stems: [] };
  if (!hasCompleteHiddenTable(facts)) {
    return { status: 'unknown', stems: [] };
  }
  const hidden = Object.values(facts.hidden).flat();
  const exact = hidden.filter(item => item.stem === stem);
  if (exact.length) return { status: 'same_stem', stems: exact.map(item => item.stem) };
  const element = facts.elementOf?.(stem);
  const sameElement = element
    ? hidden.filter(item => facts.elementOf?.(item.stem) === element)
    : [];
  return sameElement.length
    ? { status: 'same_element_only', stems: [...new Set(sameElement.map(item => item.stem))] }
    : { status: 'absent', stems: [] };
}

// 食神生财、伤官用财的专篇另列根气与身强条件；只把这些条件用于
// 高低准入，不反向改写第10篇已确认的“成格”事实。
function additionalArticleRankEvidence(facts, family, strength, qing, formationHits = []) {
  const visible = (...gods) => facts.visible.filter(item => gods.includes(item.tenGod));
  const pending = (id, reason, programHint = null) => ({ id, status: 'undetermined', reason, programHint });
  const article = data => ({
    textLayer: '电子录文，正文与注文层级待核',
    routeStatus: 'relationship_assessed',
    status: 'article_facts_recorded',
    ...data,
  });

  const luJieOutput = formationHits.find(item => item.evidenceScope === 'project_lu_jie_output_without_wealth_officer');
  if (family === '劫' && luJieOutput) {
    const seasonal = luJieOutput.verifiedSubconditions.find(item => item.id === 'seasonal-distinction');
    return article({
      ruleId: 'ZQ46-16', source: luJieOutput.source, quote: luJieOutput.text,
      conditions: luJieOutput.verifiedSubconditions,
      sourceAssessment: seasonal?.status === 'present' ? '原篇以春木或秋金用食伤为特举，本盘在该季节范围。' : null,
      limitation: '本篇季节附评不转换为通用高低等级；食伤泄太过的通根范围为项目可核口径。',
    });
  }

  const rootedSealLightWealth = formationHits.find(item => item.evidenceScope === 'project_rooted_seal_light_wealth');
  if (family === '印' && rootedSealLightWealth) return article({
    ruleId: rootedSealLightWealth.id, source: rootedSealLightWealth.source, quote: rootedSealLightWealth.text,
    conditions: rootedSealLightWealth.verifiedSubconditions,
    limitation: '第10篇此句说明印格成败。第36篇另论财根深或食伤生财的取舍与层次，本条不把“财根轻”转换成通用高低。',
  });
  const rootedBodySealUsesOutput = formationHits.find(item => item.evidenceScope === 'project_rooted_body_seal_uses_output');
  if (family === '印' && rootedBodySealUsesOutput) return article({
    ruleId: rootedBodySealUsesOutput.id, source: rootedBodySealUsesOutput.source, quote: rootedBodySealUsesOutput.text,
    conditions: rootedBodySealUsesOutput.verifiedSubconditions,
    limitation: '本条以身印均通本气稳根、食伤独透可用作项目充分条件。第10篇此句判断成格，层次各项另核。',
  });
  const outcomeWithFood = formationHits.find(item => item.evidenceScope === 'project_combines_wealth_preserves_food');
  if (family === '印' && outcomeWithFood) return article({
    ruleId: outcomeWithFood.id, source: outcomeWithFood.source, quote: outcomeWithFood.text,
    conditions: outcomeWithFood.verifiedSubconditions,
    sourceAssessment: '第36篇对合财存食有专门评语，本处核实财、印与同一食神的结构。',
    limitation: '仍需按全局条件评定，而非从单合推论化气或通用等级。',
  });
  const bladeWealth = formationHits.find(item => item.evidenceScope === 'project_blade_output_feeds_rooted_wealth');
  if (family === '刃' && bladeWealth) return article({
    ruleId: bladeWealth.id, source: bladeWealth.source, quote: bladeWealth.text,
    conditions: bladeWealth.verifiedSubconditions,
    sourceAssessment: '第44篇列阳刃用食伤转刃生财一路，另与建禄月劫比较。',
    limitation: '通根与生向采用项目取证范围；按本篇显示评语，整局仍核其他破因及高低。',
  });

  const financeRoute = qing?.relationship === '财旺生官';
  const financeHit = formationHits.find(item => item.evidenceScope === 'project_wealth_officer_rooted');
  if (family === '财' && (financeRoute || (visible('正官').length > 0
    && ['正财', '偏财'].some(god => facts.tenGods.has(god))))) {
    const hurting = visible('伤官');
    const kill = visible('七杀');
    const hasHiddenTable = hasCompleteHiddenTable(facts);
    const killsHidden = hasHiddenTable && Object.values(facts.hidden).flat().filter(item => item.tenGod === '七杀');
    const mixture = !hasHiddenTable || kill.length > 0 || killsHidden.length > 0;
    return article({
      ruleId: 'ZQ34-04', source: SOURCE.wealth,
      routeStatus: financeRoute && !['candidate', 'undetermined'].includes(qing.status)
        ? 'relationship_assessed' : 'visible_route_candidate',
      quote: '有财旺生官者，身强而不透伤官，不混七煞，贵格也。',
      conditions: [
        financeHit?.verifiedSubconditions?.find(item => item.id === 'body-strong')
          ?? pending('body-strong', '专篇要求身强，程序旺衰仅供参考。', strength?.status),
        { id: 'hurting-not-exposed', status: hurting.length ? 'absent' : 'present', evidence: hurting.map(item => `${item.stem}伤官透干`) },
        { id: 'officer-not-mixed-with-kill', status: mixture ? 'undetermined' : 'present',
          evidence: [...kill.map(item => `${item.stem}七杀透干`), ...(killsHidden || []).map(item => `${item.stem}七杀藏支`)],
          reason: mixture ? '有杀时须核是否实际混官及有无取清。' : null },
      ],
      gradeBlockers: financeRoute && hurting.length ? ['hurting-not-exposed'] : [],
      sourceAssessment: financeHit ? '卷内称条件齐全的财旺生官为贵局。当前身强采用项目结构口径，原文评语单列。' : null,
      limitation: '透伤直接不满足本专条；官杀透藏分别列证，未核去留时不能把见杀直接写成混官。',
    });
  }

  const foodControl = formationHits.find(item => ['project_kill_control_rooted',
    'project_wealth_precedes_food_controls_kill', 'project_seal_checks_excess_food'].includes(item.evidenceScope));
  if (family === '煞' && foodControl && visible('食神').length === 1) return article({
    ruleId: 'ZQ40-02', source: SOURCE.kill,
    quote: '煞用食制者，上也，煞旺食强而身健，极为贵格。',
    conditions: foodControl.verifiedSubconditions,
    sourceAssessment: foodControl.evidenceScope === 'project_seal_checks_excess_food'
      ? '专篇另列印先食后，以印损食之太过。此处按项目结构核到同一食神受制，通用层次仍须核情力。'
      : foodControl.evidenceScope === 'project_wealth_precedes_food_controls_kill'
      ? '专篇另列财先食后分路；当前核实同一杀的生制次序，格局层次仍须核双方实际力度。'
      : '专篇把煞用食制列为上路；当前仅确认成格的项目结构，煞旺食强身健的程度仍须另核。',
    limitation: '上路是专篇对取用路线的比较，最高等级仍需满足经核实的情力条件。',
  });

  const sealRoute = qing?.relationship === '印用七煞';
  if (family === '印' && (sealRoute || (visible('七杀').length > 0
    && ['正印', '偏印'].some(god => facts.tenGods.has(god))))) {
    return article({
      ruleId: 'ZQ36-08', source: SOURCE.seal,
      routeStatus: sealRoute ? 'relationship_assessed' : 'visible_route_candidate',
      quote: '故必身重印轻，或身轻印重，有所不足，始为有性。',
      conditions: [
        pending('heavy-body-light-seal', '核日主能承而印偏轻，七杀是否补印。', strength?.status),
        pending('light-body-heavy-seal', '核身轻印重及印是否能承接杀气。', strength?.status),
      ],
      limitation: '两路为择一条件，须分别核身印轻重和印的作用；同见杀印只确认生克方向。',
    });
  }

  const killSealRoute = qing?.relationship === '七杀生印';
  if (family === '煞' && (killSealRoute || (visible('七杀').length > 0 && visible('正印', '偏印').length > 0))) {
    const roots = hasCompleteHiddenTable(facts) ? new Set(facts.hidden.month.map(item => item.stem)) : null;
    const killRoots = roots ? visible('七杀').filter(item => roots.has(item.stem)) : [];
    const sealRoots = roots ? visible('正印', '偏印').filter(item => roots.has(item.stem)) : [];
    return article({
      ruleId: 'ZQ40-06', source: SOURCE.kill,
      routeStatus: killSealRoute ? 'relationship_assessed' : 'visible_route_candidate',
      quote: '戊与辛同通月令，是煞印有情也。',
      conditions: [
        { id: 'kill-seal-share-month-root', status: !roots ? 'undetermined' : killRoots.length && sealRoots.length ? 'present' : 'absent',
          evidence: [...killRoots, ...sealRoots].map(item => `${item.stem}${item.tenGod}同干根见月支`) },
        pending('seal-protects-kill', '核所取用印是否实际护杀，以及财、食各自的作用。'),
      ],
      limitation: '同通月令是本篇例证，未命中例式仍可能按其他有情路线判断。',
    });
  }
  return null;
}

function specialArticleRankEvidence(facts, family, strength, qing, formationHits = []) {
  const article = additionalArticleRankEvidence(facts, family, strength, qing, formationHits);
  if (article) return article;
  if (family !== '食' && family !== '伤') return null;
  const exposedGods = facts.visibleGods ?? new Set();
  if (family === '伤' && qing?.relationship === '伤官佩印') {
    const seals = facts.visible.filter(item => ['正印', '偏印'].includes(item.tenGod));
    const sealRoots = seals.map(item => ({ stem: item.stem, root: assessStemRoot(facts, item.stem) }));
    const rootStatus = sealRoots.some(item => item.root.status === 'same_stem') ? 'present'
      : sealRoots.some(item => ['unknown', 'same_element_only'].includes(item.root.status))
        ? 'undetermined' : 'absent';
    return {
      ruleId: 'cheng-shang-pei-yin',
      source: SOURCE.successFailure,
      quote: '伤官佩印而伤官旺，印有根，伤官格成也。',
      textLayer: '电子录文，正文与注文层级待核',
      conditions: [
        { id: 'seal-exposed', status: seals.length ? 'present' : 'absent', evidence: seals.map(item => `${item.stem}${item.tenGod}透干`) },
        { id: 'seal-root', status: rootStatus,
          evidence: sealRoots.map(item => `${item.stem}根气${item.root.status}${item.root.stems.length ? `（${item.root.stems.join('、')}）` : ''}`) },
        { id: 'hurting-prosperous', status: 'undetermined', reason: '原文“伤官旺”没有已校准的古籍数值门槛。' },
        { id: 'body-slightly-weak', status: 'undetermined', programHint: strength?.status ?? null,
          reason: '《论伤官》另要求“身稍弱”方为秀气；程序旺衰不能代替本篇定性。' },
      ],
      status: rootStatus === 'present' ? 'article_facts_recorded' : 'rank_blocked_by_article_condition',
      limitation: '印根按同干藏根核实；伤官旺、身稍弱仍须结合全局判定，不用程序阈值冒充古法。',
    };
  }
  const foodWealthRoute = family === '食' && exposedGods.has('食神')
    && (exposedGods.has('正财') || exposedGods.has('偏财'));
  const hurtingWealthRoute = family === '伤' && exposedGods.has('伤官')
    && (exposedGods.has('正财') || exposedGods.has('偏财'));
  if (!['食神生财', '伤官生财'].includes(qing?.relationship)
    && !foodWealthRoute && !hurtingWealthRoute) return null;
  const wealth = facts.visible.filter(item => ['正财', '偏财'].includes(item.tenGod));
  const wealthRoots = wealth.map(item => ({ stem: item.stem, god: item.tenGod,
    root: assessStemRoot(facts, item.stem) }));
  const rootedWealth = wealthRoots.some(item => item.root.status === 'same_stem');
  const wealthRootStatus = rootedWealth ? 'present'
    : wealthRoots.some(item => ['unknown', 'same_element_only'].includes(item.root.status))
      ? 'undetermined' : 'absent';
  const dayRoot = assessStemRoot(facts, facts.dayStem);
  const conditions = family === '食' ? [
    { id: 'wealth-exposed', status: wealth.length ? 'present' : 'absent',
      evidence: wealth.map(item => `${item.stem}${item.tenGod}透干`) },
    { id: 'wealth-root', status: wealthRootStatus,
      evidence: wealthRoots.map(item => `${item.stem}${item.god}根气${item.root.status}${item.root.stems.length ? `（${item.root.stems.join('、')}）` : ''}`) },
    { id: 'body-strong', status: 'undetermined', programHint: strength?.status ?? null,
      reason: '专篇“身强”没有已校准的古籍数值门槛。' },
    { id: 'food-prosperous', status: 'undetermined',
      reason: '专篇“食旺”没有已校准的古籍数值门槛。' },
  ] : [
    { id: 'body-root', status: dayRoot.status === 'same_stem' ? 'present'
      : dayRoot.status === 'absent' ? 'absent' : 'undetermined',
      evidence: dayRoot.stems },
    { id: 'body-strong', status: 'undetermined', programHint: strength?.status ?? null,
      reason: '专篇“身强”没有已校准的古籍数值门槛。' },
  ];
  const missingHardCondition = family === '食'
    ? conditions.some(item => ['wealth-exposed', 'wealth-root'].includes(item.id)
      && item.status !== 'present')
    : conditions.some(item => item.id === 'body-root' && item.status !== 'present');
  const mixedWealthExposed = family === '食'
    && wealth.some(item => item.tenGod === '正财')
    && wealth.some(item => item.tenGod === '偏财');
  return {
    ruleId: family === '食' ? 'ZQ38-01' : 'ZQ42-02',
    source: family === '食' ? SOURCE.food : SOURCE.hurtingOfficer,
    quote: family === '食' ? '财要有根，不必偏正叠出，如身强食旺而财透，大贵之格。'
      : '只要身强而有根，便为贵格。',
    textLayer: '电子录文，正文与注文层级待核',
    conditions,
    routeStatus: ['食神生财', '伤官生财'].includes(qing?.relationship)
      ? 'relationship_assessed' : 'visible_route_candidate',
    highRankCautions: mixedWealthExposed
      ? ['食神生财而正偏财同时透干；《论食神》另谓“偏正叠出，富贵不巨”，不能直接给最高等。'] : [],
    status: missingHardCondition ? 'rank_blocked_by_article_condition' : 'article_facts_recorded',
    limitation: '根气只核同干藏根；身强、食旺仍为古籍定性词，程序旺衰仅作提示，不代替专篇裁断。',
  };
}

// 《论阳刃》区分官煞透露根深与藏而不露/露而根浅。只呈现可核事实，
// 不把“根深、根浅”擅自换算成等级或程序阈值。
function yangRenOfficerRootEvidence(facts, family) {
  if (family !== '刃') return null;
  const columns = { year: '年支', month: '月支', day: '日支', hour: '时支' };
  const officerKillFacts = ['正官', '七杀'].map(god => {
    const visible = facts.visible.filter(item => item.tenGod === god);
    const hidden = Object.entries(facts.hidden ?? {}).flatMap(([column, items]) =>
      (items ?? []).filter(item => item.tenGod === god)
        .map(item => `${columns[column] ?? column}藏${item.stem}`));
    if (!visible.length && !hidden.length) return { god, visible, hidden, detail: `${god}未见` };
    if (!visible.length) return { god, visible, hidden, detail: `${god}仅藏（${hidden.join('、')}），未透` };
    const roots = visible.map(item => {
      const root = assessStemRoot(facts, item.stem);
      const rootLocations = Object.entries(facts.hidden ?? {}).flatMap(([column, items]) =>
        (items ?? []).filter(hiddenItem => hiddenItem.stem === item.stem)
          .map(() => `${columns[column] ?? column}藏${item.stem}`));
      const stemColumns = { year: '年干', month: '月干', day: '日干', hour: '时干' };
      return `${item.stem}${god}透于${stemColumns[item.key] ?? item.key}`
        + (root.status === 'unknown' ? '，藏干表未知'
          : root.status === 'same_stem' ? `，同干根见${rootLocations.join('、')}`
            : root.status === 'same_element_only' ? `，仅见同五行异干根（${root.stems.join('、')}）`
              : '，未见同干根');
    });
    return { god, visible, hidden, detail: roots.join('；') + (hidden.length ? `；另${hidden.join('、')}` : '') };
  });
  const rows = officerKillFacts.map(item => item.detail);
  const hiddenOnly = hasCompleteHiddenTable(facts)
    && officerKillFacts.some(item => item.hidden.length > 0)
    && officerKillFacts.every(item => item.visible.length === 0);
  const comparativeAssessment = hiddenOnly ? {
    status: 'source_supported_relative_assessment',
    direction: 'lower_than_exposed_rooted_officer_or_sha',
    label: '官杀藏而不露，原文谓其贵小',
    quote: '官煞藏而不露，或露而根浅，其贵也小。',
    scope: '仅为《论阳刃》对官杀显露层次的相对比较；不等于全局低格，也不替代本派格局成败与全局层次判断。',
  } : null;
  return {
    source: SOURCE.yangRen,
    quote: '然同是官煞制刃，而格亦有高低，如官煞露而根深，其贵也大；官煞藏而不露，或露而根浅，其贵也小。',
    detail: hiddenOnly
      ? `《论阳刃》高低比较：${rows.join('；')}。官杀均藏而不透，原文明言“其贵也小”；这是本篇内部的相对比较，不等于全局低格。若要区分“露而根深/露而根浅”，仍需解决“根深/根浅”的判据。`
      : `《论阳刃》高低线索：${rows.join('；')}。原文“根深/根浅”未给通用量化界线；这里只列透藏与同干根位置，不据此独立定全局高低。`,
    status: comparativeAssessment ? 'source_supported_comparison' : 'evidence_only',
    ...(comparativeAssessment ? { comparativeAssessment } : {}),
  };
}

// 「有力」：原文两例皆举三事俱备——格神有力、相神有力、日主有力。
// 本版逐项判，不合成一个分数；三事俱备方称有力，缺一即标出缺在何处。
function judgeLi(facts, pattern, strength, qing = null) {
  const items = [];
  const rankUseResolution = pattern?.rankUseResolution ?? null;
  const luJieRoute = rankUseResolution?.id === 'lu-jie-use-wealth-with-food'
    ? rankUseResolution : null;
  const useStem = pattern?.useGodStem ?? rankUseResolution?.useGodStem ?? null;
  const useLabel = useStem && rankUseResolution?.useGod
    ? `${useStem}（${rankUseResolution.useGod}）` : useStem;
  const useExposed = useStem ? facts.visible.some(item => item.stem === useStem) : false;
  const monthUse = useStem ? (facts.monthHidden ?? []).find(item => item.stem === useStem) : null;
  const useMonthMain = Boolean(monthUse && (monthUse.level === '本气' || facts.monthHidden?.[0]?.stem === useStem));
  const useRoot = useStem ? assessStemRoot(facts, useStem) : { status: 'absent', stems: [] };
  const useRooted = useRoot.status === 'same_stem';
  const uncertainUsePower = !useStem || useRoot.status === 'unknown' || Boolean(!useMonthMain && !useRooted);

  items.push({
    item: '格神',
    ok: Boolean(useMonthMain || useRooted),
    status: uncertainUsePower ? 'undetermined' : 'assessed',
    detail: useStem
      ? useMonthMain
        ? `${useLabel}${useExposed ? '透干且为月令本气' : '为月令本气'}`
        : useRoot.status === 'unknown'
            ? `${useLabel}${useExposed ? '虽透干' : ''}，藏干表未提供，不能断作未通根。`
          : useRoot.status === 'same_element_only'
            ? `${useLabel}${useExposed ? '透干' : '未透干'}，地支见同五行异干藏气（${useRoot.stems.join('、')}）；是否可作格神根气及其深浅待核。`
          : useRooted
            ? `${useLabel}${useExposed ? '透干且见同干藏根' : '未透干但见同干藏根'}`
            : `${useLabel}${useExposed ? '虽透干' : '未透干'}，但未见月令本气或同干藏根，当前资料不足以判格神有力。`
      : '未定用神之干',
  });

  // 相神：只在唯一的相神候选透干时评其根气；多个候选并见不按柱序擅自择一。
  const family = familyOf(pattern?.name) ?? familyOf(pattern?.useName);
  const partner = luJieRoute ? [...luJieRoute.partnerGods] : {
    官: ['正财', '偏财', '正印', '偏印'],
    财: ['正官', '食神'],
    // 第十三篇明言“印用七煞，本为贵格”，七杀也是印格的候选相神；
    // 有情与身印强弱仍分开核验，不能因这一路存在就直接定高。
    印: ['正官', '七杀'],
    食: ['正财', '偏财', '七杀'],
    煞: ['食神', '正印', '偏印'],
    伤: ['正财', '偏财', '正印', '偏印'],
    刃: ['正官', '七杀', '正财', '偏财'],
    劫: ['正官', '七杀', '正财', '偏财'],
  }[family] ?? [];
  const qingRouteResolved = Array.isArray(qing?.partnerGods)
    && !['candidate', 'undetermined'].includes(qing.status);
  const allVisiblePartners = facts.visible.filter(item => partner.includes(item.tenGod));
  const selectedPartnerGroups = [
    ['正财', '偏财'],
    ['正印', '偏印'],
  ];
  const qingPartnerGroup = qingRouteResolved
    ? selectedPartnerGroups.find(group => group.length === qing.partnerGods.length
      && group.every(god => qing.partnerGods.includes(god))) ?? null
    : null;
  const sameSelectedRole = qingPartnerGroup
    ? allVisiblePartners.every(item => qing.partnerGods.includes(item.tenGod))
    : qingRouteResolved && new Set(allVisiblePartners.map(item => item.tenGod)).size <= 1
      && allVisiblePartners.every(item => qing.partnerGods.includes(item.tenGod));
  // Multiple透干 partners are still ambiguous unless the already established
  // 情 route identifies them as the same functional role (e.g. 财星 or 印星).
  // In that case assess the whole group; never pick whichever stem came first.
  const qingResolvedPartner = qingRouteResolved
    && (allVisiblePartners.length <= 1 || sameSelectedRole);
  const qingPartnerGods = qingResolvedPartner ? qing.partnerGods : null;
  const partnerCandidates = facts.visible.filter(item => partner.includes(item.tenGod)
    && (!qingPartnerGods || qingPartnerGods.includes(item.tenGod)));
  const hiddenTableAvailable = hasCompleteHiddenTable(facts);
  const partnerHiddenCandidates = Object.entries(facts.hidden ?? {}).flatMap(([column, items]) =>
    (items ?? []).filter(item => partner.includes(item.tenGod)
      && (!qingPartnerGods || qingPartnerGods.includes(item.tenGod)))
      .map(item => ({ ...item, column })));
  const partnerItem = partnerCandidates.length === 1 ? partnerCandidates[0] : null;
  const partnerRoot = partnerItem ? assessStemRoot(facts, partnerItem.stem) : { status: 'absent', stems: [] };
  const partnerGroup = partnerCandidates.length > 1 && qingResolvedPartner && sameSelectedRole
    ? partnerCandidates : [];
  const partnerGroupRoots = partnerGroup.map(item => ({
    item,
    root: assessStemRoot(facts, item.stem),
  }));
  const partnerGroupRootStatus = partnerGroup.length === 0 ? null
    : partnerGroupRoots.every(entry => entry.root.status === 'same_stem') ? 'same_stem'
      : partnerGroupRoots.every(entry => entry.root.status === 'absent') ? 'absent'
        : 'mixed';
  // 第十三篇乙日酉月例明言「辛之禄即丁之长生，同根月令」；此处的
  // 相神根力是辛临官、丁长生同寄酉月，不要求酉支藏丁。只对该明文例式
  // 增加这项位置证据，不把十二长生泛化成其他格类的通根判据。
  const shaShiSameMonthRoot = family === '煞'
    && facts.dayStem === '乙' && facts.monthBranch === '酉'
    && facts.visible.some(item => item.stem === '辛' && item.tenGod === '七杀')
    && partnerItem?.stem === '丁' && partnerItem.tenGod === '食神'
    && growthStage('辛', '酉') === '临官'
    && growthStage('丁', '酉') === '长生';
  const partnerRooted = partnerRoot.status === 'same_stem'
    || partnerGroupRootStatus === 'same_stem' || shaShiSameMonthRoot;
  const uncertainPartnerRoot = ['unknown', 'same_element_only'].includes(partnerRoot.status)
    || partnerGroupRootStatus === 'mixed';
  items.push({
    item: '相神',
    ok: Boolean((partnerItem || partnerGroup.length) && partnerRooted),
    ...(qingResolvedPartner ? {
      selectedByQing: { relationship: qing.relationship ?? null, partnerGods: [...qingPartnerGods] },
    } : {}),
    status: (partnerCandidates.length > 1 && partnerGroup.length === 0) || uncertainPartnerRoot
      || (partnerCandidates.length === 0 && (!hiddenTableAvailable || partnerHiddenCandidates.length > 0))
      ? 'undetermined' : 'assessed',
    detail: partnerGroup.length
      ? `${qingPartnerGroup?.includes(partnerGroup[0]?.tenGod) ? qingPartnerGroup.join('、') : [...new Set(partnerGroup.map(item => item.tenGod))].join('、')}同属已识别的${qing.relationship}相神路线，逐一核根：${partnerGroupRoots.map(({ item, root }) => `${item.stem}${item.tenGod}（${({ year: '年干', month: '月干', hour: '时干' })[item.key] ?? item.key}）${root.status === 'same_stem' ? '见同干藏根' : root.status === 'absent' ? '未见同干藏根' : root.status === 'unknown' ? '藏干资料未知' : `仅见同五行异干藏根（${root.stems.join('、')}）`}`).join('；')}。${partnerGroupRootStatus === 'same_stem' ? '同类相神均有同干根。' : partnerGroupRootStatus === 'absent' ? '同类相神均未见同干根。' : '同类相神根气证据参差或未定，不能以其中一位代表全组。'}`
      : partnerCandidates.length > 1
      ? `同时见多个可能的相神（${partnerCandidates.map(item => `${item.stem}${item.tenGod}`).join('、')}），本版没有足够规则择主，不能按柱序任取其一。`
      : partnerItem
      ? partnerRoot.status === 'unknown'
        ? `${partnerItem.stem}（${partnerItem.tenGod}）透于${({ year: '年干', month: '月干', hour: '时干' })[partnerItem.key]}；藏干表未提供，不能断作无根。`
        : shaShiSameMonthRoot
        ? `辛七杀临官、丁食神长生同在酉月，符合第十三篇乙日酉月例“同根月令”的位置事实；不要求酉支藏丁。`
        : partnerRoot.status === 'same_element_only'
        ? `${partnerItem.stem}（${partnerItem.tenGod}）透于${({ year: '年干', month: '月干', hour: '时干' })[partnerItem.key]}；地支见同五行异干藏气（${partnerRoot.stems.join('、')}），是否构成相神根气及其深浅待核。`
      : `${partnerItem.stem}（${partnerItem.tenGod}）透于${({ year: '年干', month: '月干', hour: '时干' })[partnerItem.key]}${partnerRooted ? '且见同干藏根' : '未见同干藏根'}`
      : partnerHiddenCandidates.length
        ? `未见相神透干，但支中藏有${partnerHiddenCandidates.map(item => `${item.stem}${item.tenGod}（${({ year: '年支', month: '月支', day: '日支', hour: '时支' })[item.column] ?? item.column}）`).join('、')}；藏相神能否依第13篇例证判其有力，不能直接当作“无相神”。`
        : !hiddenTableAvailable
          ? '未见相神透干，且未提供完整藏干表；不能判断地支是否藏有相神，也不能当作“无相神”。'
      : '未见相神透干',
  });

  // 原文用「身强」「秋木盛」「身逢禄刃」等语，不能简化成任意一处通根。
  // 但“身逢禄刃”是可由日干与四支逐项算出的明确位置事实，不能只查月支。
  const dayRooted = Boolean(strength?.root?.hasRoot);
  const daySeatMainRoot = Boolean(strength?.root?.roots?.some(root =>
    root.where === '日柱支' && root.strongest === '本气'));
  const branchLabels = { year: '年支', month: '月支', day: '日支', hour: '时支' };
  const dayLuRenPositions = Object.entries(facts.branches ?? {}).filter(([, branch]) =>
    ['临官', '帝旺'].includes(growthStage(facts.dayStem, branch)))
    .map(([key, branch]) => `${branchLabels[key] ?? key}${branch}${growthStage(facts.dayStem, branch)}`);
  const dayLuRen = facts.luMonth === true || facts.yangRenMonth === true || dayLuRenPositions.length > 0;
  const dayProgramStrong = strength?.status === 'strong';
  const daySignalOnly = !dayLuRen && !daySeatMainRoot && (dayRooted || dayProgramStrong);
  const rootEvidenceAvailable = typeof strength?.root?.hasRoot === 'boolean';
  const dayEvidenceMissing = !rootEvidenceAvailable && !dayLuRen && !daySeatMainRoot;
  const dayOk = dayLuRen || daySeatMainRoot;
  const dayWhy = [
    dayLuRen ? (dayLuRenPositions.length ? `四支见日主临官/帝旺（${dayLuRenPositions.join('、')}）` : facts.luMonth ? '月支为禄' : '月支为刃') : null,
    daySeatMainRoot ? (strength?.root?.detail ?? '日支坐本气同五行根') : null,
    !rootEvidenceAvailable ? '旺衰结果缺少完整根气字段，不能断作无根' : null,
    dayRooted && !daySeatMainRoot ? '四支有同五行根，但不能仅据通根等同身强' : null,
    dayProgramStrong && !dayLuRen && !daySeatMainRoot ? '旺衰程序判为身强，但该程序口径未经本篇例证校准' : null,
  ].filter(Boolean);
  items.push({
    item: '日主',
    ok: dayOk,
    status: daySignalOnly || dayEvidenceMissing ? 'undetermined' : 'assessed',
    detail: dayWhy.length
      ? `日主${strength?.label ?? '未判'}，${dayWhy.join('；')}`
      : dayEvidenceMissing
        ? '未提供完整根气字段，不能把缺失资料当作日主无根。'
        : dayRooted || dayProgramStrong
        ? '日主有通根或旺衰程序强标签，但缺少足以按本篇例证确认有力的位置证据，待核。'
        : '日主既无根，旺衰亦未判强',
  });

  const hasUnresolved = items.some(item => item.status === 'undetermined');
  const okCount = items.filter(item => item.ok).length;
  const unresolvedItems = items.filter(item => item.status === 'undetermined');
  const assessedWithoutEvidence = items.filter(item => item.status !== 'undetermined' && !item.ok);
  return {
    status: hasUnresolved ? 'undetermined' : okCount === 3 ? 'strong' : okCount === 2 ? 'partial' : 'weak',
    items,
    detail: okCount === 3
      ? '格神、相神、日主三事俱备。'
      : hasUnresolved
        ? [
          okCount ? `已确认位置证据：${items.filter(item => item.ok).map(item => item.item).join('、')}` : null,
          `待核：${unresolvedItems.map(item => item.item).join('、')}`,
          assessedWithoutEvidence.length
            ? `当前未见对应位置证据：${assessedWithoutEvidence.map(item => item.item).join('、')}` : null,
        ].filter(Boolean).join('；') + '。'
        : `三事之中${3 - okCount}项未见相应位置证据：${assessedWithoutEvidence.map(item => item.item).join('、')}。`,
    quote: Q.liShaShi,
  };
}

// 「无力」：原文只举两例——煞强食旺而身无根；身强比重而财无气。
// “强/旺/比重/无气”没有程序阈值；只能列为待核迹象，不能凭计数推成低格。
function judgeWuLi(facts, pattern, strength) {
  // 杂气月的 base name 可能仍是宽泛标签；成格高低层已在上游按
  // useName 选择具体格类。无力候选必须使用同一格类，否则这一路
  // 会在“杂气格 + 已定七杀/财等用神格”时静默漏判。
  const family = familyOf(pattern?.name) ?? familyOf(pattern?.useName);
  const sees = (...names) => names.some(name => facts.visibleGods.has(name));
  const hiddenTableAvailable = hasCompleteHiddenTable(facts);
  const visibleFood = facts.visible.filter(item => item.tenGod === '食神');
  const hiddenFood = Object.entries(facts.hidden ?? {}).flatMap(([column, items]) =>
    (items ?? []).filter(item => item.tenGod === '食神')
      .map(item => ({ ...item, column })));
  if (family === '煞' && strength?.root?.hasRoot === false
    && visibleFood.length === 0 && !hiddenTableAvailable) {
    return {
      status: 'undetermined',
      detail: '日主根气输入标记无根，但未提供完整藏干表，不能确认盘中是否有食神；不把未知食神当作“食旺”低格候选。',
      quote: Q.lowest,
    };
  }
  if (family === '煞' && (visibleFood.length > 0 || hiddenFood.length > 0)
    && strength?.root?.hasRoot === false) {
    const foodEvidence = visibleFood.length
      ? `食神透干（${visibleFood.map(item => `${item.stem}${({ year: '年干', month: '月干', hour: '时干' })[item.key] ?? item.key}`).join('、')}）`
      : `食神仅藏支（${hiddenFood.map(item => `${({ year: '年支', month: '月支', day: '日支', hour: '时支' })[item.column] ?? item.column}${facts.branches?.[item.column] ?? ''}藏${item.stem}`).join('、')}）`;
    return {
      status: 'candidate',
      detail: `${foodEvidence}且日主根气输入标记无根，接近原文“煞强食旺而身无根”之例；仅藏食神不能证明“食旺”，煞强、食旺尚未得到可靠判据，不能自动定低。`,
      quote: Q.lowest,
    };
  }
  if (strength?.status === 'strong' && sees('比肩', '劫财')
    && !facts.tenGods.has('正财') && !facts.tenGods.has('偏财')
    && !hiddenTableAvailable) {
    return {
      status: 'undetermined',
      detail: '身强且透见比劫，但未提供完整藏干表，不能确认盘中是否有财；不把未提供的藏干资料当作“财无气”。',
      quote: Q.lowest,
    };
  }
  if (strength?.status === 'strong' && sees('比肩', '劫财')
    && !facts.tenGods.has('正财') && !facts.tenGods.has('偏财')) {
    return {
      status: 'candidate',
      detail: '身强、见比劫且未见财，接近原文“身强比重而财无气”之例；“比重”“财无气”尚无可靠程序判据，不能自动定低。',
      quote: Q.lowest,
    };
  }
  return null;
}

const LOW_REVIEW_RULES = Object.freeze({
  yinSha: {
    id: 'low-yin-using-sha', family: '印',
    quote: '身强印旺，透煞孤贫',
    conditions: ['bodyStrong', 'sealStrong', 'shaExposed'],
    requiredVisibleGods: ['七杀'], requiredGods: [], requiredGroups: [['正印', '偏印']],
  },
  shangPeiYin: {
    id: 'low-shang-pei-yin-excess', family: '伤',
    quote: '身主甚旺，伤官甚浅，印又太重',
    conditions: ['bodyVeryStrong', 'hurtingOfficerShallow', 'sealTooHeavy'],
    requiredGods: ['伤官'], requiredGroups: [['正印', '偏印']],
  },
  shaFood: {
    id: 'low-sha-food-no-root', family: '煞',
    quote: '煞强食旺而身无根',
    conditions: ['shaStrong', 'foodStrong', 'dayMasterRootless'],
    requiredGods: ['七杀', '食神'], requiredGroups: [],
  },
  caiBi: {
    id: 'low-cai-bi-weak-wealth', family: '财',
    quote: '身强比重而财无气',
    conditions: ['bodyStrong', 'peersHeavy', 'wealthWithoutQi'],
    requiredGods: [], requiredGroups: [['比肩', '劫财'], ['正财', '偏财']],
  },
});

function validateLowReview(review, family, facts, strength) {
  if (review == null) return { status: 'not_provided' };
  const rule = LOW_REVIEW_RULES[review.rule];
  const errors = [];
  if (!rule || rule.family !== family) errors.push('复核规则与当前格类不匹配。');
  if (review.schemaVersion !== 'bazi-rank-review-v1') errors.push('复核数据版本无效。');
  if (!String(review.adjudicatedBy ?? '').trim()) errors.push('缺少复核者身份。');
  const source = review.source ?? {};
  if (source.book !== '子平真诠' || source.chapter !== '论用神格局高低'
    || source.url !== S.url || source.quote !== Q.lowest) {
    errors.push('出处必须对应当前归档的第 13 篇及逐字归档原文。');
  }
  if (source.edition !== S.edition) errors.push('出处版本必须标明当前电子参考本。');
  if (!rule) return { status: 'invalid', errors };
  if (!String(review.ruleId ?? '').trim() || review.ruleId !== rule.id) errors.push('低格分支编号不匹配。');

  const tenGods = facts?.tenGods instanceof Set ? facts.tenGods : new Set(facts?.tenGods ?? []);
  const visibleGods = facts?.visibleGods instanceof Set ? facts.visibleGods : new Set(facts?.visibleGods ?? []);
  for (const god of rule.requiredVisibleGods ?? []) {
    if (!visibleGods.has(god)) errors.push(`命盘事实未见透干十神：${god}。`);
  }
  for (const god of rule.requiredGods) {
    if (!tenGods.has(god)) errors.push(`命盘事实未见必要十神：${god}。`);
  }
  for (const group of rule.requiredGroups) {
    if (!group.some(god => tenGods.has(god))) errors.push(`命盘事实未见必要十神组：${group.join('或')}。`);
  }
  if (rule.conditions.includes('dayMasterRootless') && strength?.root?.hasRoot !== false) {
    errors.push('程序事实未能确认日主无根；不得用外部复核覆盖此结构事实。');
  }
  for (const condition of rule.conditions) {
    const item = review.conditions?.[condition];
    if (item?.verdict !== 'affirmed' || !String(item.evidence ?? '').trim()) {
      errors.push(`条件「${condition}」缺少肯定结论或可复核依据。`);
    }
  }
  return errors.length ? { status: 'invalid', errors } : { status: 'valid', rule, source };
}

/**
 * 判格局高低。
 * @param {object} pattern  取格结果（须含 name / useGodStem）
 * @param {object} facts    chartFacts() 的产物
 * @param {object} options  { strength } 旺衰判定结果，用于「身强／身弱」一侧
 * @returns 四级位置 + 有情/有力逐项依据，不折分数
 */
export function judgePatternRank(pattern, facts, {
  strength = null,
  formationStatus = 'unprovided',
  patternExistence = null,
  formationReasons = [],
  formationCautions = [],
  formationHits = [],
  lowReview = null,
} = {}) {
  const rankableFormation = formationStatus === 'formed' || formationStatus === 'rescued';
  const subject = {
    patternName: pattern?.name ?? null,
    basePatternName: pattern?.basePattern?.name ?? pattern?.baseName ?? null,
    usePatternName: pattern?.useName ?? null,
  };
  const hasConfirmedNamedUsePattern = rankableFormation
    && typeof pattern?.useName === 'string' && pattern.useName.trim().length > 0;
  if (!pattern?.name && !hasConfirmedNamedUsePattern) {
    const reason = patternExistence?.status === 'known_without_named_pattern'
      ? `${patternExistence.label ?? '月令本气已知但没有可命名十神格名'}；另取格与成败待判，不等于无格。`
      : formationStatus === 'no_pattern' || patternExistence?.status === 'no_pattern'
        ? '上游明确标记无格；高低不适用。'
        : formationStatus === 'unformed'
          ? '格局未成，不进入格局高低评定。'
          : '当前没有可命名格局输入，取格状态未定；高低不评，这不构成无格或格败结论。';
    return {
      status: 'undetermined', level: null, label: '高低未定', family: null,
      formationStatus, patternExistence, ...subject, reason, source: S, quote: Q.thesis,
      quotes: Q, limitations: ['没有可命名格局输入时，不得从空格名推断无格；先由取格层明确状态。'],
    };
  }
  const missingFacts = [];
  if (!facts || typeof facts !== 'object') missingFacts.push('facts');
  else {
    if (!Array.isArray(facts.visible)) missingFacts.push('visible');
    if (!(facts.visibleGods instanceof Set)) missingFacts.push('visibleGods');
    if (!(facts.tenGods instanceof Set)) missingFacts.push('tenGods');
  }
  if (rankableFormation && (familyOf(pattern.name) || familyOf(pattern.useName)) && missingFacts.length) {
    return {
      status: 'undetermined',
      level: null,
      label: '盘面资料不足，不能评高低',
      ...subject,
      family: familyOf(pattern.name),
      formationStatus,
      reason: `格局高低输入缺少必要盘面事实（${missingFacts.join('、')}）；不得把字段缺失当成无透干、无相神或无根。`,
      inputIntegrity: { status: 'missing_required_facts', missing: missingFacts },
      source: S,
      quote: Q.thesis,
      quotes: Q,
      limitations: ['先用 chartFacts 从完整四柱重建透藏十神事实，再进入格局高低评定。'],
    };
  }
  if (facts?.hiddenRule) {
    const integrity = hiddenFactsIntegrity(facts);
    if (!integrity.complete) {
      return {
        status: 'undetermined',
        level: null,
        label: '高低待定',
        ...subject,
        reason: `盘面藏干/透干事实校验未通过：${integrity.reason}不进入高低定级。`,
        inputIntegrity: { status: 'invalid', reason: integrity.reason },
        formationStatus,
        source: S,
        quote: Q.thesis,
        quotes: Q,
        limitations: ['盘面事实与声明的藏干口径不一致；应先重建 chartFacts，不能继续做高低判定。'],
      };
    }
  }
  // Some mixed-month routes retain a broad/unnamed base label (for example
  // “杂气格”) while `useName` records the separately selected, named use
  // pattern. Only use that second label when the primary name has no family;
  // never let it overwrite an already identified base family. The normal
  // formationStatus gate below still prevents a mere candidate from being
  // ranked.
  const primaryFamily = familyOf(pattern.name);
  const useFamily = familyOf(pattern.useName);
  const family = primaryFamily ?? useFamily;
  const rankPatternName = primaryFamily ? pattern.name : (useFamily ? pattern.useName : pattern.name);
  if (!family) {
    return {
      status: 'undetermined',
      level: null,
      label: '高低待定',
      ...subject,
      family: null,
      formationStatus,
      reason: `「${pattern.name}」不在原文所举财官印食煞伤劫刃八类之内，本版不判高低。`,
      source: S,
      quote: Q.thesis,
      quotes: Q,
      limitations: ['此名不在本篇所举八类内；不能外推等级。'],
    };
  }
  if (!rankableFormation) {
    const why = formationStatus === 'unprovided'
      ? '未提供格局成败状态；为防止用高低结论倒推成格，本次不评高低。'
      : formationStatus === 'unformed'
        ? '格局未成，不进入格局高低评定。'
        : '格局成败待定，不进入格局高低评定。';
    const hasFacts = Array.isArray(facts?.visible)
      && facts.visibleGods instanceof Set && facts.tenGods instanceof Set;
    const rawUnrankedEvidence = hasFacts ? {
      qing: judgeQing(facts, family, pattern),
      wuQing: judgeWuQing(facts, family, strength),
      li: judgeLi(facts, pattern, strength),
      wuLi: judgeWuLi(facts, pattern, strength),
    } : null;
    const evidenceNotes = rawUnrankedEvidence
      ? [rawUnrankedEvidence.qing?.detail, rawUnrankedEvidence.wuQing?.detail,
        rawUnrankedEvidence.li?.detail, rawUnrankedEvidence.wuLi?.detail].filter(Boolean)
      : [];
    const unrankedEvidence = rawUnrankedEvidence
      ? { status: 'not_ranked', note: '仅列情力线索；格局成败未确认，不作等级结论。', ...rawUnrankedEvidence }
      : null;
    const articleEvidence = hasFacts
      ? specialArticleRankEvidence(facts, family, strength, rawUnrankedEvidence?.qing, formationHits)
      : null;
    const blockingReasons = [...new Set([
      ...formationReasons,
      ...formationCautions,
    ].filter(Boolean))];
    return {
      status: 'undetermined', level: null, label: null, basis: null,
      ...subject,
      family,
      reason: [
        why,
        blockingReasons.length ? `成败阶段待核：${blockingReasons.join('；')}` : null,
        evidenceNotes.length ? `另有${new Set(evidenceNotes).size}项情力线索仅供参考，未用于高低结论。` : null,
      ].filter(Boolean).join(' '),
      unrankedEvidence,
      articleEvidence: articleEvidence ? {
        ...articleEvidence,
        rankEffect: 'not_applied_until_formation_confirmed',
      } : null,
      adjudication: lowReview == null ? null : {
        status: 'not_applied',
        reason: '格局成败尚未确认；外部高低复核暂不执行，也不能据复核反向确认成格。',
      },
      formationStatus,
      blockingReasons,
      source: S,
      quote: Q.thesis,
      quotes: Q,
      limitations: [
        '必须先由格局成败链确认 formed；高低不得倒推格局成立。',
        '本篇原文自言「此特大略而已」，并未提供覆盖所有命盘的机械等级表。',
      ],
    };
  }

  // Keep the subject shown to the caller aligned with the named pattern that
  // actually supplies the eight-family rank rules. This is especially
  // important when the month category itself is “杂气格” but a distinct
  // month-use route has already been confirmed formed upstream.
  const rankSubject = rankPatternName === subject.patternName
    ? subject
    : { ...subject, rankedPatternName: rankPatternName };

  if (lowReview != null) {
    const adjudication = validateLowReview(lowReview, family, facts, strength);
    if (adjudication.status !== 'valid') {
      return {
        status: 'undetermined',
        level: null,
        label: '低格复核未通过',
        ...rankSubject,
        family,
        reason: '收到低格定性复核，但复核材料不完整或与命盘事实不符；不采用该结论，也不退回自动评高。',
        adjudication,
        source: S,
        quote: Q.lowest,
        assessmentNature: 'reviewer_qualitative_adjudication',
        calibrationStatus: 'unverified_review',
      };
    }
    const conditions = Object.entries(lowReview.conditions)
      .filter(([, item]) => item?.verdict === 'affirmed')
      .map(([condition, item]) => ({ condition, evidence: item.evidence }));
    return {
      status: 'judged',
      ...rankSubject,
      formationStatus,
      assessmentNature: 'reviewer_qualitative_adjudication',
      calibrationStatus: 'unverified_review',
      level: 'low',
      label: '低格条件（外部定性复核）',
      family,
      basis: `${adjudication.rule.quote}；各项定性由${lowReview.adjudicatedBy}提交，程序仅核验输入完整度与可见结构事实。`,
      adjudication: {
        ruleId: adjudication.rule.id,
        adjudicatedBy: lowReview.adjudicatedBy,
        conditions,
        source: adjudication.source,
        textLayerStatus: 'unadjudicated',
      },
      source: S,
      quote: Q.lowest,
      quotes: { thesis: Q.thesis, lowest: Q.lowest, caveat: Q.caveat },
      limitations: [
        '低格等级来自外部人工/AI定性复核，不是程序根据权重自动判定；本程序未独立验证复核者的命理判断。',
        '所引第 13 篇来自电子参考本，正文与后人解释尚未逐段辨明；引用不证明此段为沈氏定本正文。',
        '格局高低原文自谓「此特大略而已」，本输出不能视为古籍明定的通用量化算法。',
      ],
    };
  }

  const qing = judgeQing(facts, family, pattern);
  const wuQing = judgeWuQing(facts, family, strength);
  const li = judgeLi(facts, pattern, strength, qing);
  const wuLi = judgeWuLi(facts, pattern, strength);
  const articleEvidence = specialArticleRankEvidence(facts, family, strength, qing, formationHits);

  // A confirmed formation can still carry an unresolved textual “带忌” clause.
  // Keep the情/力 evidence visible, but do not call it highest until the effect
  // of that caution on the useful god has been adjudicated.
  if (formationCautions.length > 0) {
    const cautions = [...new Set(formationCautions.filter(Boolean))];
    return {
      status: 'undetermined',
      ...rankSubject,
      formationStatus,
      reason: `格局已成，但有带忌或待核候选，其对格神、相神的实际影响尚未判定，不作高低定级：${cautions.join('；')}`,
      assessmentNature: 'provisional_program_mapping',
      calibrationStatus: 'uncalibrated',
      level: null,
      label: '高低未定',
      formationLabel: '成而带忌',
      family,
      basis: `成格事实已确认；高低依据暂不定级。情力线索：${qing?.detail ?? '未识别到明确相得关系。'}；${li.detail}`,
      qing: qing ? { ...qing } : null,
      wuQing,
      li,
      wuLi,
      articleEvidence,
      formationCautions: cautions,
      blockingReasons: [...new Set([...formationReasons, ...cautions])],
      source: S,
      quote: Q.thesis,
      quotes: Q,
      limitations: [
        '带忌只作为文本列明的结构事实；其是否破坏有情、有力及具体权重尚未裁定。',
        '格局高低原文自谓「此特大略而已」，本输出不声称是已验证的通用算法。',
      ],
    };
  }

  const qingUndetermined = qing?.status === 'undetermined' || qing?.status === 'candidate';
  const hasQing = Boolean(qing) && !qingUndetermined && !wuQing;
  const hasLi = li.status === 'strong';
  const exactHighestExample = qing?.exampleLevel === 'highest_candidate';
  const yiRoot = exactHighestExample ? assessStemRoot(facts, '乙') : null;
  const yiRootLocations = exactHighestExample
    ? Object.entries(facts.hidden ?? {}).flatMap(([column, items]) =>
      (items ?? []).filter(item => item.stem === '乙')
        .map(() => `${({ year: '年支', month: '月支', day: '日支', hour: '时支' })[column] ?? column}藏乙`))
    : [];
  const secondTierCandidates = exactHighestExample && !hasLi ? [
    { id: 'sha-strong-food-slight-weak', status: 'undetermined', condition: '煞强而丁稍弱', unresolved: '七杀与食神的相对旺弱没有经本篇命例校准的比较判据。' },
    { id: 'food-strong-sha-not-high', status: 'undetermined', condition: '丁旺而煞不昂', unresolved: '食神旺与七杀不昂的相对状态没有经本篇命例校准的判据。' },
    { id: 'xin-ding-strong-yi-root-shallow', status: 'undetermined', condition: '辛丁并旺而乙根不甚深', unresolved: `辛、丁并旺未能由可见结构直接证明；乙根位置为${yiRootLocations.length ? yiRootLocations.join('、') : yiRoot?.status === 'unknown' ? '藏干资料未提供' : '未见同干藏根'}，“根不甚深”没有通用量化标准。` },
  ] : [];

  // The classical route establishes the formation/use relationship, but the
  // cited high-low chapter gives no direct 建禄用财 example or calibrated
  // mapping for this family. Do not turn “情已明、力项齐” into a generic
  // highest/second rank by extrapolation.
  if (pattern?.rankUseResolution?.id === 'lu-jie-use-wealth-with-food') {
    return {
      status: 'undetermined',
      ...rankSubject,
      formationStatus,
      assessmentNature: 'provisional_program_mapping',
      calibrationStatus: 'uncalibrated',
      level: null,
      label: '高低未定',
      family,
      reason: `禄劫用财、食伤转劫生财的成格关系已有原文条件支持；当前有力核验为${li.detail}。但《论用神格局高低》未提供这一具体组合的层次例式，不能将“有情且有力”机械映射为最高或次等。`,
      basis: `${qing?.detail ?? '有情关系未定'}；${li.detail}`,
      qing: qing ? { ...qing } : null,
      wuQing,
      li,
      wuLi,
      weakerQing: Boolean(qing?.weaker),
      source: S,
      quote: Q.thesis,
      quotes: Q,
      limitations: [
        '《论用神格局高低》未给建禄用财、食伤转劫生财的直接等级例证；本版不把其他格类的例子推广到此格。',
        '此处确认关系与位置事实，不等于已完成该格类的高低校准。',
        '原文自谓「此特大略而已」，仍须结合全局与命例校准。',
      ],
    };
  }

  let level;
  let label;
  let basis;
  if (qingUndetermined) {
    level = null;
    label = '高低未定';
    basis = `${qing.status === 'candidate' ? '有情只到候选，' : ''}${qing.detail}${li.status === 'undetermined' ? `；${li.detail}` : ''}`;
  } else if (wuQing?.status === 'confirmed' && !hasLi) {
    level = 'low';
    label = '格之低而无用者';
    basis = `既见无情之象（${wuQing.detail}），又${li.detail}`;
  } else if (wuLi?.status === 'confirmed' && !hasQing) {
    level = 'low';
    label = '格之低而无用者';
    basis = `既见无力之象（${wuLi.detail}），又未见相得之相神。`;
  } else if (exactHighestExample && hasLi && !wuQing && !wuLi) {
    level = 'highest';
    label = '格之最高者';
    basis = qing.detail;
  } else if (exactHighestExample && li.status !== 'strong') {
    level = null;
    label = '高低未定';
    basis = `符合乙日酉月辛杀丁制关系例式，但原文最高还要求有力兼有情；当前有力项未齐，不能凭例式结构直接定最高。第十三篇另列杀强/食稍弱、食旺/杀不昂、辛丁并旺而乙根不深等次等情形，但“强、稍弱、旺、不昂、根不甚深”尚无经校准的通用判据：${qing.detail}${li.detail}`;
  } else if (qing?.exampleTier === 'second') {
    level = 'second';
    label = '格之高而次者';
    basis = `符合第十三篇明确列出的次等有情例式：${qing.detail}；此为受限例式判据，不推广为其他官佩印命盘的通用等级。`;
  } else if (li.status === 'undetermined') {
    level = null;
    label = '高低未定';
    basis = `有力条件存在未定项：${li.detail}`;
  } else if (wuQing?.status === 'candidate') {
    level = null;
    label = '高低未定';
    basis = `${wuQing.detail}${li.detail}`;
  } else if (wuLi?.status === 'candidate') {
    level = null;
    label = '高低未定';
    basis = `无力低格迹象仍只到候选，不能与其他有情/有力迹象相抵后定级：${wuLi.detail}`;
  } else if (hasQing && hasLi && !qing?.weaker) {
    // 第十三篇先立通则“有情而兼有力，有力而兼有情者”属最高，后列官格、煞格为例；
    // 因此此处按情与力分别核验后的通则评最高，不要求命盘逐字复现篇中示例。
    level = 'highest';
    label = '格之最高者';
    basis = `有情关系成立且格神、相神、日主三事均有力（${qing.detail}${li.detail}）；按本篇“有情而兼有力，有力而兼有情者”通则暂列最高，仍属未校准的程序归纳。`;
  } else if (hasQing && li.status === 'partial') {
    // 情已明而有力三事未全，依篇中“有情而非情之至／有力而非力之全”归次等；
    // 只在有情关系本身已确认且其余阻断项均已排除时使用。
    level = 'second';
    label = '格之高而次者';
    basis = `有情依据已成立，有力三事并非俱全（${li.detail}）；按本篇“有情而非情之至／有力而非力之全”暂列次等，仍属未校准的程序归纳。${qing.detail}`;
  } else {
    level = null;
    label = '高低未定';
    basis = `原文次等仍要求「有情而非力之全」或「有力而非情之至」；目前未同时取得对应层级的正面依据。${qing?.detail ?? '未识别到明确的相得关系。'}${li.detail}`;
  }

  if (['highest', 'second'].includes(level)
    && articleEvidence?.status === 'rank_blocked_by_article_condition') {
    level = null;
    label = '高低未定';
    basis += `；${articleEvidence.ruleId} 专篇条件未齐：${articleEvidence.conditions
      .filter(item => ['wealth-exposed', 'wealth-root', 'body-root', 'seal-exposed', 'seal-root'].includes(item.id)
        && item.status !== 'present')
      .map(item => `${item.id}=${item.status}`).join('、')}。不能用通用情力项替代本格专篇条件。`;
  }
  if (level === 'highest' && articleEvidence?.highRankCautions?.length) {
    level = null;
    label = '高低未定';
    basis += `；${articleEvidence.highRankCautions.join('；')}不能把专篇的限制直接换算成“次等”，仍需核全局。`;
  }
  if (['highest', 'second'].includes(level) && articleEvidence?.gradeBlockers?.length) {
    level = null;
    label = '高低未定';
    basis += `；${articleEvidence.ruleId} 专篇的财旺生官路线要求不透伤官，盘中伤官已透，不能以通用情力项补足。`;
  }

  const specializedEvidence = yangRenOfficerRootEvidence(facts, family);
  if (specializedEvidence) basis += `；${specializedEvidence.detail}`;

  return {
    status: level === null ? 'undetermined' : 'judged',
    ...rankSubject,
    formationStatus,
    reason: level === null ? basis : null,
    assessmentNature: 'provisional_program_mapping',
    calibrationStatus: 'uncalibrated',
    level,
    label,
    family,
    basis,
    specializedEvidence,
    articleEvidence,
    comparativeAssessments: [
      ...(qing?.comparativeAssessment ? [qing.comparativeAssessment] : []),
      ...(specializedEvidence?.comparativeAssessment ? [specializedEvidence.comparativeAssessment] : []),
    ],
    qing: qing ? { ...qing } : null,
    secondTierCandidates,
    wuQing,
    li,
    wuLi,
    weakerQing: Boolean(qing?.weaker),
    quotes: {
      thesis: Q.thesis,
      highest: Q.highest,
      second: Q.second,
      lowest: Q.lowest,
      caveat: Q.caveat,
    },
    source: S,
    quote: Q.thesis,
    limitations: [
      '等级是本版依据篇中例证作出的程序归纳，尚无独立命例校准；不得视为古籍给出的通用算法或已验证定论。',
      '高低只按〈论用神格局高低〉所举「有情无情、有力无力」判，原文自谓「此特大略而已」，故此处亦只是大略。',
      '原文「或一字而有千钧之力，或半字而败全局之美」属随盘权衡，程序不代拟，只列出四类事实供人复核。',
      '「有力」的三事俱备是本版对原文两例（身强煞露而食神又旺／官强财透身逢禄刃）的归纳，原文未立通则。',
      '高低与成败不同轴：格败者不必低，格成者不必高，两节结论须分别看，不得互相顶替。',
    ],
  };
}

export { Q as RANK_QUOTES, familyOf as patternFamily };
