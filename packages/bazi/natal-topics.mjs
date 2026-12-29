import { elementGenerates, elementOvercomes, tenGodGroup } from './stem-branch.mjs';

const LABEL = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };
const DAMAGE = new Set(['六冲', '相刑', '三刑', '自刑', '六害', '相害', '相破']);
const TOPICS = [
  ['personality', '性格与做事方式', '现有条件不足以区分行为倾向。'],
  ['family', '原生家庭与成长资源', '可查家庭支持的线索有限，家境和父母职业需要实际资料。'],
  ['partner', '伴侣倾向与相处模式', '伴侣星与配偶宫的线索尚不足以描述具体对象。'],
  ['education', '学习方式与成长路径', '现有条件不足以细分学习方式和支持条件。'],
];
const COUNTER_CRITERIA = {
  'PERSON-OFFICER-SEAL': '官印隔位、印根受扰、印被合绊或被邻财克制，会削弱按规则和准备推进的判断。',
  'PERSON-OUTPUT': '食伤远离日主、失去可用之根或被贴身印星压制，会削弱先做后改的判断。',
  'PERSON-PEER': '日主缺少独立支根或官杀贴身制约时，不能只凭比劫判断自主性。',
  'FAMILY-SEAL': '印只靠日时根、年月至少一段支持受扰，或年、月印受财牵制时，须下调早年支持判断。',
  'FAMILY-WEALTH': '财只靠日时根、年月至少一段支持受扰，或财被邻近比劫牵制时，须下调早年资源判断。',
  'FAMILY-PALACE-TENSION': '日时另有稳定资源能接续时，年月受扰未必造成长期支持中断。',
  'PARTNER-STAR-IN-SEAT': '伴侣星失去日支同干根、受合绊，或另一类伴侣星也有根时，应保留别的画像。',
  'PARTNER-STAR-HIDDEN': '日支或呼应支被刑冲牵动、另有不同伴侣星透干有根时，宫内线索的优先级下降。',
  'PARTNER-SEAT-STYLE': '日支本气缺少同干透出佐证或配偶宫受扰时，只保留低强度的相处线索。',
  'STUDY-STRUCTURED': '官印不相接、印没有可用根或受财克时，课程和导师支持未必能持续。',
  'STUDY-PRACTICAL': '食伤不贴近日主、失去可用根或受印约束时，不能优先判实作型。',
  'STUDY-RESOURCE-COMPETITION': '财印不相接或另有未受牵制的印根和学习支持时，现实事务挤压学习的判断应减弱。',
};
const where = relation => String(relation.columns ?? '').split(/\s*[×、]\s*/u);
const label = star => `${star.position}${star.stem}（${star.tenGod}）`;
const neighbors = (a, b) => Math.abs(Object.keys(LABEL).indexOf(a) - Object.keys(LABEL).indexOf(b)) === 1;
const source = { book: '枢元', chapter: '原局专题项目判据', locator: 'packages/bazi/natal-topics.mjs',
  textLayerStatus: 'project_interpretation' };

export function inferNatalTopics(facts, sex) {
  if (facts?.status !== 'ok') return [];
  const damage = key => facts.relations.filter(row => DAMAGE.has(row.type) && where(row).includes(LABEL[key]));
  const hidden = Object.entries(facts.hidden.byPillar).flatMap(([key, stars]) => stars.map(star => ({ ...star, key })));
  const actors = facts.visible.filter(star => star.exposed).map(star => {
    const roots = facts.roots.byVisibleStem.find(row => row.key === star.key)?.exactRoots ?? [];
    return { ...star, group: tenGodGroup(star.tenGod), roots: roots.filter(root => !damage(root.key).length),
      bound: facts.relations.some(row => row.type === '天干五合' && where(row).includes(LABEL[star.key])
        && where(row).some(column => neighbors(star.key, Object.keys(LABEL).find(key => LABEL[key] === column)))) };
  });
  const live = group => actors.filter(star => star.group === group && star.roots.length && !star.bound);
  const seals = live('resource'), officers = live('officer'), output = live('output'), wealth = live('wealth'), peers = live('peer');
  const cast = star => `${label(star)}通${star.roots.map(root => `${root.position}${root.branch}同干根`).join('、')}`;
  const branch = key => hidden.find(star => star.key === key && star.level === '本气');
  const rows = [];
  const add = (id, topic, summary, evidence, counterevidence, stars, columns, timing, pressureStar) => {
    rows.push({ id, topic, status: counterevidence.length || !facts.complete ? 'qualified' : 'supported',
      summary, evidence, counterevidence: [...counterevidence, ...(!facts.complete ? ['时柱未知，未观察到的反证仍须保留。'] : [])],
      counterCriteria: COUNTER_CRITERIA[id],
      targets: { stems: stars.map(star => ({ key: star.key, stem: star.stem, pressure: star === pressureStar })), branches: [...new Set(columns)] },
      timing, source });
  };
  const controls = (list, target) => list.filter(star => elementOvercomes(star.element, target.element) && neighbors(star.key, target.key));
  const describeRelations = list => list.map(row => `${row.columns}${row.characters}${row.type}`);
  const month = branch('month');
  const day = branch('day');

  const ordered = officers.flatMap(official => seals.filter(seal => neighbors(official.key, seal.key)
    && elementGenerates(official.element, seal.element)).map(seal => [official, seal]))[0];
  if (ordered) {
    const [official, seal] = ordered;
    add('PERSON-OFFICER-SEAL', 'personality',
      '面对规则明确的任务，倾向先弄清要求、找资料，再按步骤交付。遇到标准含糊或反复变动时，可能花更多时间确认方向。',
      [cast(official), cast(seal), `两干相邻，${official.stem}生${seal.stem}，印再生${facts.dayStem}。`],
      controls(wealth, seal).map(star => `${label(star)}贴克同一个印，现实投入可能打断这套准备节奏。`),
      ordered, ordered.flatMap(star => star.roots.map(root => root.key)), '原来依靠规则与准备的做事方式');
  }
  const expressive = output.find(star => neighbors(star.key, 'day'));
  if (expressive) add('PERSON-OUTPUT', 'personality',
    '碰上能亲手推进的任务，更倾向先试做、拿出结果，再根据反馈调整。讨论中也更容易用例子或成品解释想法。',
    [cast(expressive), `食伤邻近日主，${facts.dayStem}生${expressive.stem}。`],
    controls(seals, expressive).map(star => `${label(star)}贴克此食伤，先求稳和先试做可能交替出现。`),
    [expressive], expressive.roots.map(root => root.key), '表达、试错与交付节奏');
  const selfDirected = peers.find(star => neighbors(star.key, 'day'));
  if (selfDirected && facts.roots.dayMaster.sameElementRoots.some(root => !damage(root.key).length)) {
    add('PERSON-PEER', 'personality', '有熟悉的同伴或同类经验可参考时，倾向自己定节奏、和同辈互相检验。合作中更在意谁能定方案、谁负责收尾。',
      [cast(selfDirected), '日主另有不受当前刑冲害破的同类支根。'],
      officers.filter(star => neighbors(star.key, 'day')).map(star => `${label(star)}贴近制身，制度或考核可能压缩自主空间。`),
      [selfDirected], selfDirected.roots.map(root => root.key), '自主决定与同辈协作的空间');
  }

  for (const [group, id, summary] of [
    ['resource', 'FAMILY-SEAL', '原生家庭的支持更容易体现为照料、学习指导或有人提供信息和门路。实际能得到多少，还要看支持能否持续。'],
    ['wealth', 'FAMILY-WEALTH', '成长环境里较容易看到物质或实际办事资源，例如家人安排预算、提供工具或代办事务。这里只判断资源的表现形式。'],
  ]) {
    const pool = group === 'resource' ? seals : wealth;
    const provider = pool.find(star => ['year', 'month'].includes(star.key)
      && star.roots.some(root => ['year', 'month'].includes(root.key)));
    if (!provider) continue;
    const competitors = group === 'resource' ? wealth : peers;
    add(id, 'family', summary, [cast(provider), '透干和根都落在年、月的早年范围。'],
      [...describeRelations([...new Set([...damage('year'), ...damage('month')])]),
        ...controls(competitors, provider).map(star => `${label(star)}贴克同一资源星，持续性须核对。`)],
      [provider], provider.roots.filter(root => ['year', 'month'].includes(root.key)).map(root => root.key),
      group === 'resource' ? '家人提供的指导及照料支持' : '家人的物质和办事支持');
  }
  const familyPressure = [...new Set([...damage('year'), ...damage('month')])].filter(row =>
    where(row).includes('年柱') && where(row).includes('月柱'));
  if (familyPressure.length && (['resource', 'wealth'].includes(tenGodGroup(month.tenGod))
    || hidden.some(star => star.key === 'year' && star.level === '本气' && ['resource', 'wealth'].includes(tenGodGroup(star.tenGod))))) {
    add('FAMILY-PALACE-TENSION', 'family', '成长中，家里不同成员提供支持的方式可能有分歧，或资源分配要随环境调整。更适合核对照料和投入的变化。',
      describeRelations(familyPressure), [...seals, ...wealth].filter(star => star.roots.some(root => ['day', 'hour'].includes(root.key)))
        .map(star => `${cast(star)}，原局另有可承接的资源。`), [], ['year', 'month'], '早年宫位所示的家庭分工或资源安排');
  }

  const partnerGroup = sex === 'male' ? 'wealth' : sex === 'female' ? 'officer' : null;
  const spouse = partnerGroup ? live(partnerGroup) : [];
  const connected = spouse.find(star => star.roots.some(root => root.key === 'day'));
  if (connected) {
    const summaries = {
      正财: '伴侣画像偏向务实和稳定，双方较容易通过日常分工、预算安排和兑现承诺建立信任。',
      偏财: '伴侣画像偏向灵活和能应变，相处时容易围绕资源安排和行动效率建立默契，也需要谈清边界。',
      正官: '伴侣画像偏向守约、有责任感，双方较容易在时间、责任和承诺讲清楚时相处得稳。',
      七杀: '伴侣画像偏向行动快、重效率，相处时可能更快推进决定，步调不一致时需要留出协商空间。',
    };
    add('PARTNER-STAR-IN-SEAT', 'partner', summaries[connected.tenGod],
      [cast(connected), '同一个伴侣星的同干根在日支配偶宫。'],
      spouse.filter(star => star.tenGod !== connected.tenGod).map(star => `${cast(star)}另有不同伴侣星取向，画像需并列核对。`),
      [connected], ['day'], '伴侣画像对应的关系分工与相处节奏');
  }
  if (partnerGroup && !connected && !damage('day').length) {
    const seatStar = hidden.find(star => star.key === 'day' && tenGodGroup(star.tenGod) === partnerGroup);
    const echo = seatStar && hidden.find(star => star.key !== 'day' && star.stem === seatStar.stem && !damage(star.key).length);
    if (echo && !actors.some(star => star.stem === seatStar.stem)) {
      add('PARTNER-STAR-HIDDEN', 'partner', partnerGroup === 'wealth'
        ? '伴侣画像的线索偏向实际照应。可以从能否一起安排日常、相互承担开支与时间来理解关系如何深入。'
        : '伴侣画像的线索偏向责任与行动。可以从对方是否守约、是否愿意协商分工来理解信任如何建立。',
      [`日支${seatStar.branch}内藏${seatStar.tenGod}${seatStar.stem}。`,
        `${echo.position}${echo.branch}也藏同一个${echo.stem}，两个支位目前可相互印证。`],
      ['两个依据均在藏干，只能说相处中可能显出这种模式。', ...spouse.map(star => `${cast(star)}在配偶宫之外，须并列核对。`)],
      [], ['day', echo.key], '相处中逐渐显出的伴侣倾向');
    }
  }
  const seatRoles = {
    resource: '相处更看重理解和照顾，能否给彼此恢复和学习的空间是重点。',
    output: '相处更看重交流和生活节奏，容易通过一起做事、分享想法建立亲近感。',
    wealth: '相处更看重日常安排与投入能否落实，金钱、时间和分工适合提早讲清。',
    officer: '相处更看重承诺和边界，双方对责任、进度的理解比口头表态更重要。',
    peer: '相处更看重平等与自主。双方可以像伙伴一样协作，也容易在谁做决定上产生拉扯。',
  };
  const seatPeers = actors.filter(star => star.stem === day.stem);
  if (seatRoles[tenGodGroup(day.tenGod)] && (seatPeers.length || damage('day').length)) {
    add('PARTNER-SEAT-STYLE', 'partner', seatRoles[tenGodGroup(day.tenGod)],
      [`日支${day.branch}本气${day.stem}为${day.tenGod}。`,
        ...seatPeers.map(star => `${label(star)}与日支同干。`), ...describeRelations(damage('day'))],
      [...(damage('day').length ? ['配偶宫有受扰线索，关系安排更依赖现实磨合。'] : []),
        ...(!connected ? ['未形成伴侣星通日支的交叉证据，只描述相处偏好。'] : [])],
      seatPeers, ['day'], '日常相处方式与共同安排');
  }

  if (ordered) add('STUDY-STRUCTURED', 'education',
    '有课程框架、导师或明确考核目标时，较容易持续推进。学习过程适合先形成清晰提纲，再用练习确认自己是否掌握。',
    [cast(ordered[0]), cast(ordered[1]), '官星与印星相邻相生，印再生日主。'],
    controls(wealth, ordered[1]).map(star => `${label(star)}贴克承担学习支持的印，工作或资源投入可能挤压学习。`),
    ordered, ordered[1].roots.map(root => root.key), '导师、课程资源与考试准备');
  if (expressive) add('STUDY-PRACTICAL', 'education',
    '更容易通过讲给别人听、做项目或重复实操来检验理解。只听课时进展可能不易察觉，有阶段产出时更容易看到差距。',
    [cast(expressive), '食伤贴近日主，支持将理解转成表达或成果的方向。'],
    controls(seals, expressive).map(star => `${label(star)}贴克输出，在反复补资料时可能推迟动手。`),
    [expressive], expressive.roots.map(root => root.key), '练习、项目成果和能力验证');
  for (const seal of seals) {
    const pressure = controls(wealth, seal)[0];
    if (!pressure) continue;
    add('STUDY-RESOURCE-COMPETITION', 'education',
      '学习容易受兼职、工作任务或预算占用影响。资源齐全时可以学得深入，任务并行时更需要固定时间和可量化的小目标。',
      [cast(seal), cast(pressure), `${pressure.stem}贴克同一个有根的印。`],
      seals.filter(star => star.stem !== seal.stem && !controls(wealth, star).length)
        .map(star => `${cast(star)}，另有未被同一路财星牵制的学习支持。`),
      [seal, pressure], seal.roots.map(root => root.key), '工作投入与学习资源的取舍', pressure);
    break;
  }
  return TOPICS.map(([id, title, pending]) => ({ id, title, pending,
    findings: rows.filter(row => row.topic === id) }));
}

export function applyNatalTopicTransits(topics, assessment, pillars) {
  const findings = topics.flatMap(topic => topic.findings.map(item => ({ ...item, topicTitle: topic.title })));
  return [...(assessment?.luck ?? []), ...(assessment?.years ?? [])].flatMap(period => {
    const matches = findings.flatMap(item => {
      const hits = (period.impacts ?? []).flatMap(impact => {
        const relations = item.targets.branches.includes(impact.key)
          ? impact.relations.filter(row => DAMAGE.has(row.type) || item.topic === 'partner' && row.type === '六合') : [];
        const stemTarget = item.targets.stems.find(star => star.key === impact.key && star.stem === pillars[impact.key]?.stem);
        const stemEffect = impact.stem.status;
        return [
          ...relations.map(row => ({ direction: DAMAGE.has(row.type) ? 'adverse' : 'contact',
            text: `${impact.position}${row.characters}${row.type}` })),
          ...(stemTarget && ['support', 'control'].includes(stemEffect)
            ? [{ direction: (stemEffect === 'support') !== stemTarget.pressure ? 'supportive' : 'adverse',
              text: impact.stem.text + (stemTarget.pressure ? '，作用对象是原局占用学习资源的一方' : '') }] : []),
        ];
      });
      if (!hits.length) return [];
      const adverse = hits.some(hit => hit.direction === 'adverse');
      const supportive = hits.some(hit => hit.direction === 'supportive');
      const direction = adverse && supportive ? '扶助和牵制同时出现' : adverse ? '原局条件受到牵制'
        : supportive ? '原有条件获得扶助或牵制减轻' : '相处安排有协调线索';
      return [{ id: `${period.id}-${item.id}`, natalId: item.id, topic: item.topicTitle, scope: period.scope,
        when: period.when, pillar: period.pillar, summary: `${period.scope}${period.when} ${period.pillar}触及${item.timing}，${direction}。`,
        evidence: hits.map(hit => hit.text), counterevidence: item.counterevidence, counterCriteria: item.counterCriteria, source: item.source }];
    });
    return matches;
  });
}
