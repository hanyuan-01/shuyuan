// Observable position/root evidence; these facts do not establish action strength.
const ORDER = { year: 0, month: 1, day: 2, hour: 3 };
const COLUMNS = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };
export const OFFICER_ACTION_POLICY = Object.freeze({
  id: 'officer-action-evidence-v2', nature: 'structural_evidence_only',
  description: '记录柱位、同干根、争合与反制；这些事实本身不证明克制力度、合绊、合去或救应成功。',
});

export function officerActionContext(facts, relations) {
  const roots = facts.roots?.byVisibleStem ?? [];
  const root = star => roots.find(item => item.key === star.key && item.stem === star.stem);
  const rooted = star => root(star)?.exactRootStatus === 'present';
  const combos = star => relations.filter(item => item.type === '天干五合'
    && String(item.columns).split('×').map(s => s.trim()).includes(COLUMNS[star.key])
    && String(item.characters).includes(star.stem));
  const binding = star => {
    const pairs = combos(star);
    if (!pairs.length) return { status: 'absent', pairs, policy: OFFICER_ACTION_POLICY };
    const pair = pairs[0];
    const keys = Object.keys(COLUMNS).filter(key => String(pair.columns).includes(COLUMNS[key]));
    const actors = keys.map(key => ({ key, stem: facts.stems[key] }));
    const blockers = [];
    if (pairs.length !== 1 || actors.some(actor => combos(actor).length !== 1)) blockers.push('存在争合或一干多合');
    if (keys.length !== 2 || Math.abs(ORDER[keys[0]] - ORDER[keys[1]]) !== 1) blockers.push('合干隔位，未确认合绊作用');
    if (keys.includes('day')) blockers.push('合涉及日主，合向身与合去须另判');
    const unmetCriteria = ['合而不合、合绊、合去与合化的实际结果尚无可执行判据'];
    return { status: 'undetermined', pairs, actors,
      structuralConditionsMet: blockers.length === 0,
      unmetCriteria,
      blockers, policy: OFFICER_ACTION_POLICY,
      limitation: '无争合且相邻只证明位置结构，不证明七杀已被合绊或已取清。' };
  };
  const control = (from, to, counteractors = []) => {
    const unresolved = [];
    const distance = Math.abs(ORDER[from.key] - ORDER[to.key]);
    if (distance !== 1 && !([from.key, to.key].includes('month')
      && [from.key, to.key].includes('hour'))) unresolved.push('作用双方隔位，存在另一透干介入');
    if (!rooted(from)) unresolved.push('制方未见同干藏根');
    if (combos(from).length) unresolved.push('制方参与五合');
    if (combos(to).length) unresolved.push('受制方另有五合牵制');
    if (counteractors.length) unresolved.push('制方另受克制，须先解反制');
    return { status: 'undetermined',
      structuralConditionsMet: unresolved.length === 0,
      from, to, unresolved: [...unresolved, '实际制克程度及受制神能否继续作用尚未核定'],
      policy: OFFICER_ACTION_POLICY };
  };
  return { root, rooted, combos, binding, control };
}
