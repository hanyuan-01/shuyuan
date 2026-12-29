import { elementGenerates, elementOvercomes, tenGodGroup } from './stem-branch.mjs';
import { collectPillarEvidence } from './pillar-evidence.mjs';

const labels = { peer: '比劫帮身', resource: '印星生身', output: '食伤泄身', wealth: '财星耗身', officer: '官杀制身' };
const counters = {
  resource: { wealth: '财克印' },
  peer: { officer: '官杀制比劫' },
  output: { resource: '印制食伤' },
  wealth: { peer: '比劫克财' },
  officer: { output: '食伤制官杀' },
};
const name = star => `${star.position}${star.stem}`;
const rootName = root => root.position.endsWith('支藏') ? `${root.position}${root.stem}` : `${root.position}${root.branch}藏${root.stem}`;

export function assessSupportActions(facts, direction, periods = []) {
  const { stars, hidden } = collectPillarEvidence(facts, periods);
  const supported = star => star.availableRoots.length > 0 && !star.combinations.length;
  const routes = stars.map(star => {
    const controls = stars.filter(from => counters[star.role][from.role] && elementOvercomes(from.element, star.element))
      .map(from => ({ kind: counters[star.role][from.role], from: from.id, to: star.id, rooted: supported(from),
        text: `${name(from)}克${name(star)}（${counters[star.role][from.role]}）` }));
    const backing = star.availableRoots.map(rootName);
    const conflicts = [...controls,
      ...star.combinations.map(relation => ({ kind: '五合牵制', columns: relation.columns,
        text: `${name(star)}参与${relation.characters}五合，作用待核` })),
      ...(star.roots.length && !backing.length ? [{ kind: '根位全受触及',
        columns: [...new Set(star.roots.flatMap(root => root.disturbedBy.flatMap(relation => relation.columns)))],
        text: `${name(star)}的同类根位${star.roots.map(rootName).join('、')}均见冲刑害破` }] : []),
    ];
    const status = star.combinations.length || controls.some(control => control.rooted) || star.roots.length && !backing.length
      ? 'contested' : backing.length && !controls.length ? 'supported' : 'conditional';
    return { id: star.id, name: name(star), role: star.role, label: labels[star.role], status, backing, conflicts,
      reasons: backing.length ? [`可核对的同类根 ${backing.join('、')}`] : ['缺可单列的同类根支持'] };
  });

  // A controlled, combined or exposed-only star cannot establish either side of a relay.
  const steady = roles => stars.filter(star => roles.includes(star.role)
    && routes.find(route => route.id === star.id).status === 'supported');
  const chains = [
    { id: 'officer_resource', label: '官杀生印，印再生身', from: steady(['officer']), to: steady(['resource']) },
    { id: 'output_wealth', label: '食伤泄身，财承其泄', from: steady(['output']), to: steady(['wealth']) },
    { id: 'wealth_officer', label: '财耗身并生官杀', from: steady(['wealth']), to: steady(['officer']) },
  ].flatMap(chain => chain.from.flatMap(from => chain.to.filter(to => elementGenerates(from.element, to.element))
    .map(to => ({ id: chain.id, label: chain.label, from: from.id, to: to.id, text: `${name(from)}生${name(to)}（${chain.label}）` }))));

  const favor = direction === '扶' ? ['resource', 'peer'] : direction === '抑' ? ['output', 'wealth', 'officer'] : [];
  const preferred = routes.filter(route => favor.includes(route.role) && route.status === 'supported');
  const reinforced = new Set(chains.flatMap(chain => {
    if (direction === '扶' && chain.id === 'officer_resource') return [chain.to];
    if (direction === '抑' && chain.id === 'output_wealth') return [chain.from, chain.to];
    return [];
  }));
  const conditional = routes.filter(route => favor.includes(route.role) && route.status !== 'supported');
  const competing = direction === '抑' ? preferred.filter(route => route.role === 'officer' &&
    chains.some(chain => chain.id === 'officer_resource' && chain.from === route.id)) : [];
  const eligible = preferred.filter(route => !competing.includes(route));
  const first = eligible.filter(route => reinforced.has(route.id));
  const primary = first.length ? first : eligible;
  const secondary = eligible.filter(route => !primary.includes(route));
  const latent = hidden.filter(star => favor.includes(tenGodGroup(star.tenGod))
    && !stars.some(visible => visible.role === tenGodGroup(star.tenGod)));
  const status = !direction ? 'undetermined' : new Set(primary.map(route => route.role)).size > 1
    ? 'parallel' : primary.length ? 'priority' : 'conditional';
  const summary = status === 'undetermined' ? '身势取向未定，生克与承接分开列。'
    : status === 'parallel' ? `以下路径均有根气，暂并列：${primary.map(route => route.name + route.label).join('、')}。`
      : primary.length ? `先看${primary.map(route => route.name + route.label).join('、')}。${secondary.length ? '其余有根路径可作辅助。' : ''}`
        : '目前缺少有根且牵制已排开的透干路径，保留受制、未通根或藏支候选。';
  return { status, summary, routes, primary, secondary, conditional, competing, latent, chains,
    ruleNature: 'project_interpretation',
    limitation: '排序采用明透、同类根位和已见制约的项目口径。五合与冲刑害破只改变证据状态，实际力道和化气另核。' };
}

export function compareSupportActions(before, after) {
  return after.routes.flatMap(route => {
    const previous = before.routes.find(item => item.id === route.id);
    const wasPrimary = before.primary.some(item => item.id === route.id);
    const isPrimary = after.primary.some(item => item.id === route.id);
    const evidence = route.conflicts.filter(conflict => !previous?.conflicts.some(item => item.text === conflict.text));
    const addedRoots = route.backing.filter(root => !previous?.backing.includes(root));
    const lostRoots = (previous?.backing ?? []).filter(root => !route.backing.includes(root));
    if (wasPrimary && !isPrimary) {
      return [{ kind: route.status === 'contested' ? 'primary_contested' : 'priority_shift', route, evidence, lostRoots }];
    }
    if (!wasPrimary && isPrimary) {
      const kind = previous?.status === 'contested' && addedRoots.length ? 'primary_reopened' : 'primary_added';
      return [{ kind, route, evidence, addedRoots }];
    }
    if (previous?.status === 'supported' && route.status === 'contested') {
      return [{ kind: 'route_contested', route, evidence, lostRoots }];
    }
    if (previous && (addedRoots.length || lostRoots.length)) {
      return [{ kind: 'root_changed', route, evidence, addedRoots, lostRoots }];
    }
    return [];
  });
}
