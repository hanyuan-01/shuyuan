// 《子平真诠》〈论墓库刑冲之说〉：刑冲是关系事实，不是自动开库取格。
const SOURCE = Object.freeze({
  book: '子平真诠', chapter: '论墓库刑冲之说',
  locator: 'knowledge/classics/sources/ziping-wz/chapter-018.txt:18-27',
  textLayer: '电子录文候选，正文与注文未校定',
  ruleId: 'ZQ18-03',
  quote: '是故四墓不忌刑冲，刑冲未必成格。',
});

export function reviewStorehouseClash(facts, relations = []) {
  if (!facts?.storeMonth) return {
    status: 'not_applicable', ruleId: 'ZQ18-03', source: SOURCE, clashes: [],
  };
  const month = facts.branches?.month;
  const clashes = (relations ?? []).filter(item => item.type === '六冲'
    && String(item.columns ?? '').includes('月柱'));
  const exposedStoreGods = (facts.visible ?? []).filter(item =>
    (facts.hidden?.month ?? []).some(hidden => hidden.stem === item.stem));
  // 第17篇第05段的两个甲辰例式。只核作者列出的可观察条件；
  // “印格不清”“壬难通月令”仍需单独证明作用链，不能从共见直接推出。
  const jiaChenRen = facts.dayStem === '甲' && month === '辰'
    && (facts.visible ?? []).some(item => item.stem === '壬');
  const chapter17Examples = jiaChenRen ? [
    ...((facts.visible ?? []).some(item => item.stem === '丙') ? [{
      ruleId: 'ZQ17-A09', status: 'structure_observed_effect_undetermined',
      source: { book: '子平真诠', chapter: '论杂气如何取用',
        locator: 'knowledge/classics/sources/ziping-wz/chapter-017.txt:05',
        textLayer: '电子录文候选，正文与注文未校定' },
      checked: [
        { condition: '甲日辰月，壬印与丙火均透', status: 'present' },
        { condition: '申子会水局', status: ['year', 'day', 'hour'].some(key => facts.branches?.[key] === '申')
          && ['year', 'day', 'hour'].some(key => facts.branches?.[key] === '子') ? 'structure_present' : 'not_complete' },
        { condition: '丙火生辰中戊土并使印格不清', status: 'undetermined' },
      ],
    }] : []),
    ...(clashes.some(item => String(item.characters ?? '').includes('戌')) ? [{
      ruleId: 'ZQ17-A10', status: 'structure_observed_effect_undetermined',
      source: { book: '子平真诠', chapter: '论杂气如何取用',
        locator: 'knowledge/classics/sources/ziping-wz/chapter-017.txt:05',
        textLayer: '电子录文候选，正文与注文未校定' },
      checked: [
        { condition: '甲日辰月，壬印透干', status: 'present' },
        { condition: '戌冲月令辰', status: 'present', evidence: clashes.map(item => item.characters) },
        { condition: '冲动月令土气，使壬印不能通月令', status: 'undetermined' },
      ],
    }] : []),
  ] : [];
  return {
    status: 'applied', ruleId: 'ZQ18-03', source: SOURCE,
    monthBranch: month,
    clashes: clashes.map(item => ({ type: item.type, columns: item.columns,
      characters: item.characters })),
    exposedStoreGods: exposedStoreGods.map(item => ({ stem: item.stem,
      tenGod: item.tenGod, position: item.key })),
    chapter17Examples,
    checked: [
      { condition: '月令是辰戌丑未四库', status: 'present', evidence: [month] },
      { condition: '月库受六冲', status: clashes.length ? 'present' : 'absent',
        evidence: clashes.map(item => `${item.characters}（${item.columns}）`) },
      { condition: '月库藏干另见透干', status: exposedStoreGods.length ? 'present' : 'absent',
        evidence: exposedStoreGods.map(item => `${item.position}干${item.stem}${item.tenGod}`) },
      { condition: '透干或会支是否已按本格条件完成取清与成败', status: 'undetermined' },
    ],
    decision: '刑冲不作为自动开库或成格的独立依据；仍按透干、会支及对应格类成败逐条判断。',
    limitation: '四库土财官与水财官逢冲的作用不同；本条不把所有刑冲判为有利或有害。',
  };
}
