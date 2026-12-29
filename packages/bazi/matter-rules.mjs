import { tenGodGroup } from './stem-branch.mjs';

const source = { book: '枢元', chapter: '岁运事项推断', locator: 'packages/bazi/matter-rules.mjs',
  textLayerStatus: 'project_interpretation' };
const DISRUPTION = new Set(['六冲', '相刑', '六害', '相破']);
const TURNING = new Set([...DISRUPTION, '六合']);
const topicStars = (star, topic) => topic.mainStars.includes(star?.tenGod ?? star?.targetGod);
const group = star => tenGodGroup(star?.tenGod ?? star?.targetGod);

const RULES = [
  { id: 'career-responsibility', topicId: 'career', anchor: '官杀对应职责、制度与考核',
    natalGroup: 'officer',
    subject: '岗位职责或考核要求的调整', condition: '若已有工作、任职或考核安排，可观察职责范围、期限与可用支持是否变化',
    test: ({ stem, impact, topic }) => group(stem) === 'officer' && impact.key === 'day'
      && impact.stem.status === 'control' && topicStars(stem, topic) },
  { id: 'career-institution-support', topicId: 'career', anchor: '岁运助原局官杀，职责、流程或考核要求的作用加强',
    subject: '现有职责加重或需要承接新的考核要求', condition: '若已有岗位或组织关系，关注工作量和责任范围是否变化',
    test: ({ impact, topic }) => topicStars(impact, topic) && impact.stem.status === 'support' },
  { id: 'career-institution-control', topicId: 'career', anchor: '岁运克原局官杀，指向职责或制度关系受到牵制',
    subject: '既定工作安排、审批或汇报关系需要重议', condition: '若手头有待审批事项或明确的汇报流程，核对是否发生调整或返工',
    test: ({ impact, topic }) => topicStars(impact, topic) && impact.stem.status === 'control' },
  { id: 'wealth-cash-flow', topicId: 'wealth', anchor: '财星对应可支配资源，财临日主形成耗身线索',
    natalGroup: 'wealth',
    subject: '收入、支出或资金周转增加安排', condition: '若已有生意、回款或支出计划，关注回款时间与投入是否匹配',
    test: ({ stem, impact }) => group(stem) === 'wealth' && impact.key === 'day' && impact.stem.status === 'reverse_control' },
  { id: 'wealth-sharing', topicId: 'wealth', anchor: '比劫直接克原局财星，涉及共同资源的竞争和分配',
    subject: '合作中的分账、回款或资金使用边界需要调整', condition: '取决于是否已有合伙、共同投入或应收账款',
    test: ({ stem, impact }) => group(stem) === 'peer' && group(impact) === 'wealth' && impact.stem.status === 'control' },
  { id: 'marriage-seat', topicId: 'marriage', anchor: '日支按现有专题口径作配偶宫，岁运合冲牵动双方相处安排',
    subject: '伴侣相处方式或共同生活安排的协调', condition: '若已有伴侣，关注同住、异地、时间分配等安排；若未建立关系，此条只提示相处条件变化',
    branch: true, test: ({ impact, relation }) => impact.key === 'day' && TURNING.has(relation?.type) },
  { id: 'marriage-partner-star', topicId: 'marriage', anchor: '按本盘采用的六亲取星口径，原局伴侣星受到岁干或运干直接作用',
    subject: '相处中的时间、责任或承诺安排需要协商', condition: '已有伴侣且近期涉及共同决定时，关注双方投入和预期是否一致',
    test: ({ impact, topic }) => topicStars(impact, topic) && impact.stem.status === 'control' },
  { id: 'study-resources', topicId: 'study', anchor: '印星是学业与支持资源的线索，岁运透印直接生身',
    natalGroup: 'resource',
    subject: '获得学习支持或增加培训、备考安排', condition: '若已有进修、备考或技能学习计划，可观察指导、教材与时间资源的变化',
    test: ({ stem, impact, topic }) => topicStars(stem, topic) && group(stem) === 'resource'
      && impact.key === 'day' && impact.stem.status === 'support' },
  { id: 'study-cost', topicId: 'study', anchor: '财星对原局印星形成克向，对应现实资源与学习安排之间的取舍',
    subject: '培训预算、工作时间和学习投入的取舍', condition: '若正在学习或备考，关注费用和工作占用能否影响学习节奏',
    test: ({ stem, impact, topic }) => group(stem) === 'wealth' && topicStars(impact, topic) && impact.stem.status === 'control' },
  { id: 'children-arrangements', topicId: 'children', anchor: '此条采用时柱为子女宫的宫位口径',
    subject: '子女的陪伴、作息或教育分工需要重新安排', condition: '仅对已有子女或承担照料责任的处境适用',
    branch: true, test: ({ impact, relation }) => impact.key === 'hour' && TURNING.has(relation?.type) },
  { id: 'parents-care', topicId: 'parents', anchor: '此条采用年、月柱为长辈与家庭支持线索的宫位口径',
    subject: '与父母长辈的往来、照料时间或家庭分工需要协调', condition: '若已有长辈照料或家庭事务，关注往来与责任安排',
    branch: true, test: ({ impact, relation, topic }) => ['year', 'month'].includes(impact.key)
      && DISRUPTION.has(relation?.type) && topicStars(impact, topic) },
  { id: 'people-cooperation', topicId: 'people', anchor: '比劫同类相助对应同辈参与，具体合作与竞争仍取决于现实关系',
    subject: '同辈加入、协作分工或资源协调', condition: '若已有团队、项目或共同任务，关注分工、边界与资源调配',
    test: ({ stem, impact, topic }) => topicStars(stem, topic) && group(stem) === 'peer'
      && group(impact) === 'peer' && impact.stem.status === 'support' },
];

export function inferTimedMatters({ assessment, whole, topics, addEvidence, strengthId }) {
  const matters = [];
  for (const row of [...(assessment?.luck ?? []), ...(assessment?.years ?? [])]) {
    if (row.status === 'invalid_input' || row.when.includes('未给')) continue;
    const stem = row.incoming[0];
    for (const rule of RULES) {
      const topic = topics.find(item => item.id === rule.topicId);
      if (!topic) continue;
      const natalGroup = whole?.groups.find(item => item.id === rule.natalGroup);
      const natalStars = natalGroup ? [...natalGroup.exposed, ...natalGroup.hidden] : [];
      if (rule.natalGroup && !natalStars.length) continue;
      const triggers = row.impacts.flatMap(impact => {
        const relations = rule.branch ? impact.relations : [null];
        return relations.filter(relation => rule.test({ stem, impact, relation, topic }))
          .map(relation => ({ impact, relation, text: relation ?
            `${row.scope}支与原局${impact.position}见${relation.characters}${relation.type}` :
            `${impact.stem.text}，对象为${impact.targetGod}` }));
      });
      if (!triggers.length) continue;
      const id = `matter-${row.id}-${rule.id}`;
      const triggerText = triggers.map(item => item.text).join('；');
      const relevantStem = rule.branch ? row.incoming.find(item => topicStars(item, topic)) : stem;
      const preferences = row.methods.flatMap(method => method.matches.filter(item => item.star === relevantStem)
        .map(item => ({ method: method.name, direction: item.direction, condition: item.condition,
          status: item.status, stem: item.star.stem, position: item.star.position, source: item.source })));
      const natalText = natalStars.map(item => `${item.position}${item.branch ? `${item.branch}藏` : ''}${item.stem}${item.tenGod}`).join('、');
      const anchor = [rule.anchor, natalText ? `原局见${natalText}` : null].filter(Boolean).join('，');
      const anchorId = addEvidence(`${id}-anchor`, '断事规则', anchor, source);
      const triggerId = addEvidence(`${id}-trigger`, '断事引动', `${row.scope}${row.when} ${row.pillar}：${triggerText}`, source);
      const preferenceIds = preferences.map((item, index) => addEvidence(`${id}-preference-${index}`, '断事喜忌条件',
        `${item.method}对${item.position}${item.stem}列${item.direction === 'favor' ? '喜' : '忌'}向（${item.status === 'candidate' ? '候选' : '有条件'}）：${item.condition}`, item.source));
      const positions = new Set(triggers.map(item => item.impact.position));
      const combined = (row.jointImpacts ?? []).filter(item => positions.has(item.position)
        && item.part === (rule.branch ? '支' : '干'));
      const combinedEvidence = combined.map((item, index) => addEvidence(`${id}-combined-${index}`, '断事运岁合看',
        `${item.position}${item.part}：${item.luckEffect.text}；${item.yearEffect.text}`, source));
      matters.push({ id, periodId: row.id, topicId: topic.id, topic: topic.name, scope: row.scope, when: row.when, pillar: row.pillar,
        status: 'conditional_scenario', ruleNature: 'project_topic_interpretation', ruleId: rule.id, source,
        matters: [rule.subject], anchor, natalStars, triggers, preferences, combined,
        text: `${row.scope}${row.when} ${row.pillar}的事项候选是${rule.subject}。${triggerText}。${anchor}。`,
        reasoning: [{ stage: '原局专题', evidenceIds: [anchorId, ...topic.findings.filter(item =>
          item.source && ['事实', '条件成立', '门派'].includes(item.kind)).slice(0, 2).map(item => item.evidenceId)] },
        { stage: '身势依据', evidenceIds: [strengthId] }, { stage: '方法喜忌背景', evidenceIds: preferenceIds },
        { stage: '岁运作用', evidenceIds: [triggerId, ...combinedEvidence] }],
        natalInteractions: triggers.map(item => ({ position: item.impact.position, items: [{ detail: item.text }] })),
        ruleEffects: [{ ruleId: rule.id, source, effectStatus: 'conditional_topic_application' }],
        unresolved: [
          ...(!preferences.length ? ['规则命中，三法未提供针对该触发干的可用喜忌'] : []),
          ...(preferences.some(item => item.direction === 'favor') && preferences.some(item => item.direction === 'avoid')
            ? ['同一触发干有喜忌分歧，各自适用条件见下列依据'] : []),
          ...(row.context && row.context.status !== 'available' ? ['所属大运未唯一确定，当前按流年独立看'] : []),
          '生克、合冲是盘面作用线索，具体事件及结果须结合现实情境确认',
        ],
        missingContext: rule.condition,
      });
    }
  }
  return matters;
}
