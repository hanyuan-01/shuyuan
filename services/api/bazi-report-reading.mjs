// DeepSeek 适配层：只负责「把本地已算定的结论组织成通顺解读」。
//
// 硬约束（对应项目 AI 架构要求）：
//   1. 排盘、取格、旺衰、用神、成败、六亲、专题、岁运全部由本地规则算出，
//      本模块不接受模型对这些结果的改写、补充或「再判断」。
//   2. 送给模型的每一项都带 id 与出处；模型只能引用已有 id，不得新增。
//   3. 返回的 citations 逐个校验：出现未知 id 即判 invalid_response，整段解读作废，
//      由调用方回退到本地纯文本（local_only），绝不把未经核对的文字交给用户。
//   4. 无密钥、超时、接口异常一律降级为 local_only，本地功能不受影响。
import { reportToText } from '../../packages/bazi/report.mjs';

const ENDPOINT = 'https://api.deepseek.com/chat/completions';
const INDEPENDENT = new Set(['support', 'climate', 'blind']);

/** 把「《书》〈篇〉」拆成书与篇；拆不出就返回 null，绝不补空篇名冒充出处。 */
function splitSource(text) {
  if (!text) return null;
  const raw = String(text).trim();
  const matched = /^《([^》]+)》(.*)$/.exec(raw);
  if (!matched) return null;
  // 书名后的「卷二〈论十干合〉〈论十干化气〉」整段即为篇目定位，照录不改写，
  // 也不把「卷二」丢掉——丢了就无法回查到具体篇。
  const rest = matched[2].trim();
  return { book: matched[1], chapter: rest || null, quote: null };
}

/** 把报告压成「可引用条目表」：每条都有稳定 id，便于回查与校验。 */
export function buildEvidence(report) {
  if (INDEPENDENT.has(report?.school) && report.status !== 'invalid_input' && report.sections?.length) {
    const sections = report.sections.map(item => ({ section: item.title, status: report.status }));
    const items = [];
    let section = null;
    let period = '';
    for (const line of reportToText(report).split('\n')) {
      const heading = /^【(.+)】$/u.exec(line);
      if (heading) {
        section = heading[1];
        period = '';
        continue;
      }
      if (line.startsWith('── ')) {
        period = line.slice(3);
        continue;
      }
      if (!section || !line.trim()) continue;
      const fullText = period ? `${period}：${line}` : line;
      items.push({ id: `${report.school}-${items.length + 1}`, section,
        kind: '本地判据或说明', fullText, text: fullText.slice(0, 400), source: null });
    }
    return { items, sections };
  }
  if (report?.status !== 'ok') return { items: [], sections: [] };
  const items = [];
  const byId = new Map();
  const push = (id, section, kind, text, source) => {
    if (!text) return;
    const item = {
      id,
      section,
      kind,
      text: String(text).slice(0, 400),
      fullText: String(text),
      source: source ? {
        book: source.book, chapter: source.chapter, quote: source.quote ?? null,
        locator: source.locator ?? null, edition: source.edition ?? null,
        textLayerStatus: source.textLayerStatus ?? source.textLayer ?? source.layerStatus ?? null,
        textLayerNote: source.textLayerNote ?? null,
      } : null,
    };
    const old = byId.get(id);
    if (old && old.section === item.section && old.text === item.text) return;
    if (old) {
      let index = 2;
      while (byId.has(`${id}#${index}`)) index++;
      item.id = `${id}#${index}`;
    }
    byId.set(item.id, item);
    items.push(item);
  };

  if (report.basicPattern) {
    push('basic-pattern', '月令格局', '基础取格', report.basicPattern.summary,
      report.basicPattern.sources?.[0]);
  }
  for (const entry of report.readingChain?.evidence ?? []) {
    const section = entry.id.startsWith('reading-preference-') ? '用神忌神'
      : entry.id.startsWith('reading-transit-') || entry.id.startsWith('matter-') ? '大运流年趋势' : '整体解读链';
    push(entry.id, section, entry.kind, entry.text, entry.source);
  }
  for (const matter of report.readingChain?.matters ?? []) {
    push(matter.id, '大运流年趋势', matter.precision === 'topic_timing_hint' ? '专题细层提示' : '条件性事项候选',
      `${matter.text}；依据条目：${matter.reasoning.flatMap(stage => stage.evidenceIds).join('、')}；尚未确认：${matter.unresolved.join('；')}；${matter.missingContext}`,
      report.readingChain.source);
  }
  for (const section of report.sections) {
    if (section.section === '整体概况' && section.headline) {
      push('overview', section.section, '结论标签', section.headline, null);
    }
    if (section.section === '月令格局' && section.name) {
      const state = section.patternStatus?.status ?? section.status;
      push('pattern', section.section, '格局',
        `月令本格${section.baseName ?? '未定'}；取格${section.name}；成败状态${state}（${section.patternStatus?.finalLabel ?? '待定'}）：${section.basis ?? ''}`,
        section.source);
      for (const line of section.procedure ?? []) push('pattern-proc-' + items.length, section.section, '取格过程', line, section.source);
    }
    if (section.section === '月令格局') {
      for (const route of section.candidateRoutes ?? []) {
        push(`pattern-route-${route.stem ?? route.name}`, section.section, '并列取用候选',
          `${route.name}${route.stem ? '（' + route.stem + '）' : ''}：${route.limitation}`, null);
        for (const evaluation of route.applicableRules ?? []) {
          if (!['candidate', 'condition_hit', 'rejected'].includes(evaluation.status)) continue;
          push(`pattern-route-rule-${route.stem ?? route.name}-${evaluation.id}`, section.section,
            '候选逐路条件', `${route.name}之${evaluation.id}［${evaluation.status}］：${evaluation.reason ?? '已核盘面条件，取用主次未定。'}`,
            evaluation.source ?? null);
        }
      }
    }
    if (section.section === '日主旺衰' && section.text) {
      push('strength', section.section, '旺衰', section.text, section.sources?.[0] ?? null);
    }
    if (section.section === '五行干支关系') {
      // 五行分布：只报可见天干与藏干合计，不合成「某行强弱」的结论。
      const visible = section.visibleElements ?? {};
      const parts = Object.entries(visible).map(([element, count]) => `${element}${count}`);
      if (parts.length) push('elements-visible', section.section, '五行可见', `天干五行：${parts.join('、')}。`, null);
      for (const row of section.relations ?? []) {
        push(`relation-${row.type}-${row.columns}`, section.section, '干支关系',
          `${row.type}（${row.columns}）：${row.characters ?? ''}${row.label ? '　' + row.label : ''}`,
          splitSource(row.source));
      }
      // 藏干按柱列出，供模型说明「透与不透」。report 里每柱直接是藏干数组。
      for (const [position, stems] of Object.entries(section.hidden ?? {})) {
        if (!Array.isArray(stems) || stems.length === 0) continue;
        const text = stems
          .map(item => `${item.stem}${item.level ? '(' + item.level + ')' : ''}${item.tenGod ? '·' + item.tenGod : ''}`)
          .join('、');
        push(`hidden-${position}`, section.section, '藏干', `${position}柱藏：${text}。`, null);
      }
    }
    if (section.section === '十神六亲') {
      // 宫位与星两法各自登记，不合并成一句「某亲如何」。
      for (const [kin, rows] of Object.entries(section.located ?? {})) {
        if (!rows?.length) continue;
        const places = rows.map(row => `${row.position}${row.stem}（${row.tenGod}${row.exposed ? '，透' : row.level ? '，藏' + row.level : ''}）`);
        push(`kin-${kin}`, section.section, '六亲·' + kin, `${kin}见于${places.join('、')}。`, null);
      }
      // 子息取法两家不可调和，逐家登记，不合成一句。
      for (const school of section.childSchools?.schools ?? []) {
        push(`child-school-${school.id}`, section.section, '子息取法',
          `${school.school}：男取${school.male}、女取${school.female}`, null);
      }
    }
    if (section.section === '用神忌神') {
      for (const system of section.systems ?? []) {
        if (system.status !== 'ok') continue;
        push('usegod-' + system.system, section.section, '用神·' + system.system, system.conclusion, system.sources?.[0] ?? null);
      }
    }
    if (section.section === '格局成败救应') {
      if (section.officerDecision) {
        const decision = section.officerDecision;
        push('officer-decision', section.section, '正官格判定',
          `正官格［${decision.status}］：${decision.reasons.join('；')}；结论性质：${decision.conclusionNature}；${decision.operationalPolicy?.description ?? ''}`, decision.source);
        for (const route of decision.routes) {
          if (route.status === 'not_matched') continue;
          push(`officer-route-${route.id}`, section.section, '正官格路线',
            `${route.name}［${route.status}］；已见：${route.required.filter(check => check.status === 'present').map(check => check.evidence?.join('、')).filter(Boolean).join('；') || '无'}；未决：${[...route.blocked, ...route.unresolved].join('；') || '无'}`,
            route.source);
        }
        for (const damage of decision.damageReviews ?? []) {
          push(`officer-${damage.id}`, section.section, '正官格伤克与救应对象',
            `${damage.attacker.position}${damage.attacker.stem}克${damage.target.position}${damage.target.stem}；救应：${damage.rescueOptions.map(option => `${option.actor.position}${option.actor.stem}制同一伤官（${option.status}）`).join('、') || '未见透印制该伤'}；作用状态：${damage.status}；采用程序位置与根气解释，不推断现实事件。`,
            decision.source);
        }
        for (const [index, review] of (decision.interactions?.branchReviews ?? []).entries()) {
          push(`officer-branch-${index}`, section.section, '正官合冲与根气',
            `${review.characters}${review.type}；涉及${review.affectedRoots.map(star => `${star.branch}藏${star.stem}${star.tenGod}`).join('、')}；${review.decision}`, decision.source);
        }
        if (decision.detailedRank) {
          push('officer-detailed-rank', section.section, '正官情力判定',
            `${decision.detailedRank.conclusion}；限制：${decision.detailedRank.limitations.join('；')}`, decision.source);
        }
        for (const star of decision.interactions?.hidden ?? []) {
          if (!['正官', '七杀', '伤官', '正印', '偏印', '正财', '偏财'].includes(star.tenGod)) continue;
          push(`officer-hidden-${star.key}-${star.stem}`, section.section, '正官格藏透作用',
            `${star.key}支${star.branch}藏${star.stem}${star.tenGod}：${star.note}`, decision.source);
        }
      }
      for (const kind of ['成', '败', '带忌', '救应']) {
        for (const hit of section.hits?.[kind] ?? []) {
          push('quality-' + hit.id, section.section, '成败·' + kind, `${hit.text}（本盘：${hit.detail}）`, hit.source);
        }
      }
      for (const candidate of section.candidates ?? []) {
        push(`quality-candidate-${candidate.id}-${items.length}`, section.section, '成败·待核候选',
          `${candidate.id}：${candidate.text ?? ''}；已见：${candidate.detail ?? '局部条件'}；未决：${(candidate.openQuestions ?? []).join('、') || candidate.reason || '必要条件尚未核全'}。此项不计格成。`,
          candidate.source ?? null);
      }
      // 高低与成败不同轴，须各自成条：成败答「格成立否」，高低答「既成之格气象厚薄」。
      if (section.rank?.label) {
        push('rank-' + (section.rank.level ?? 'undetermined'), section.section, '格局高低',
          `${section.rank.label}${section.rank.family ? '（' + section.rank.family + '类）' : ''}：${section.rank.basis ?? section.rank.reason ?? ''}`,
          section.rank.source ?? null);
        for (const row of section.rank.li?.items ?? []) {
          push('rank-li-' + row.item, section.section, '高低·' + row.item,
            `${row.ok ? '备' : '缺'}：${row.detail}`, null);
        }
      }
    }
    if (section.section === '大运流年趋势') {
      const pushTransitRules = (scope, key, row) => {
        for (const hit of row?.touchDetails?.hits ?? row?.touch?.hits ?? []) {
          if (!hit.ruleId) continue;
          const evidence = hit.transitEvidence;
          const trigger = evidence?.hidden?.length
            ? `${evidence.branch}支藏${evidence.hidden.map(item => `${item.stem}（${item.tenGod}）`).join('、')}`
            : `${evidence?.stem ?? ''}${evidence?.branch ?? ''}（${evidence?.tenGod ?? '十神待核'}）`;
          push(`transit-${scope}-${key}-${hit.ruleId}-${items.length}`, section.section,
            `${scope}·格局规则触及`,
            `${scope}${row.pillar ?? ''}触及规则 ${hit.ruleId}：${trigger}；${hit.note ?? hit.detail ?? ''}；状态：${hit.effectStatus ?? hit.status ?? '触及候选'}。`,
            hit.source ?? null);
        }
      };
      const pushTransitThemes = (scope, key, row) => {
        for (const theme of row?.themeCandidates ?? []) {
          push(`transit-theme-${scope}-${key}-${theme.topicId}-${items.length}`, section.section,
            `${scope}·命理主题候选`,
            `${scope}${row.pillar ?? ''}（规则触发十神：${(theme.triggerTenGods ?? []).join('、') || '待核'}）触及规则${(theme.ruleIds ?? []).join('、')}；作用状态：${(theme.ruleEffects ?? []).map(effect => `${effect.ruleId}=${effect.effectStatus}${effect.conditionAssessment ? '／' + effect.conditionAssessment : ''}`).join('、') || '仅触及'}；对应${theme.topic}：${theme.topicEvidence}；${theme.limitation}`,
            theme.topicSource ?? null);
          for (const source of theme.topicSources ?? []) {
            push(`transit-theme-school-${scope}-${key}-${theme.topicId}-${items.length}`, section.section,
              `${scope}·主题门派依据`, `${theme.topic}并列取法：《${source.book}》〈${source.chapter}〉：${source.quote ?? '原句待核'}`,
              source);
          }
        }
      };
      for (const row of section.luck ?? []) {
        push('luck-' + row.pillar, section.section, '大运',
          `${row.pillar}（${row.tenGod}）${row.startYear}–${row.endYear}：${row.toNatal?.summary ?? ''}；触及：${row.touch?.summary ?? ''}`, null);
        pushTransitRules('大运', row.pillar, row);
        pushTransitThemes('大运', row.pillar, row);
      }
      for (const row of section.years ?? []) {
        // 只给 status 会得到「与大运：ok」，模型看不出是战是冲是和是好，故给关系本身。
        const relation = row.toLuck?.relations?.length
          ? row.toLuck.relations.map(hit => hit.type).join('、')
          : (row.toLuck?.reason ?? row.toLuck?.summary ?? row.toLuck?.status ?? '');
        push('year-' + row.year, section.section, '流年',
          `${row.year} ${row.pillar}（${row.tenGod}）：${row.toNatal?.summary ?? ''}；与大运：${relation}`, null);
        pushTransitRules('流年', row.year, row);
        pushTransitThemes('流年', row.year, row);
      }
      // 流月引动是本节第五层。只列引动与触及，不判吉凶——原文未立按月断吉凶之条。
      for (const month of section.flowMonths?.months ?? []) {
        const touch = month.touch ? `；触及：${month.touch}` : '';
        push('month-' + month.name, section.section, '流月引动',
          `${month.name} ${month.pillar}（${month.tenGod}）${month.beginsAt?.slice(0, 10) ?? ''}：${month.toNatal ?? ''}${touch}`, null);
        pushTransitRules('流月', month.name, month);
        pushTransitThemes('流月', month.name, month);
      }
      for (const day of section.flowDays?.days ?? []) {
        if (day.date !== section.flowDays.date) continue;
        push(`day-${day.date}-${day.beginsAt ?? day.pillar}`, section.section, '流日',
          `${day.date} ${day.pillar}（${day.tenGod}）：${day.toNatal?.summary ?? day.summary ?? ''}；与流月：${day.toMonth?.summary ?? day.toMonth?.reason ?? day.toMonth?.status ?? '待核'}`, null);
        pushTransitRules('流日', `${day.date}-${day.pillar}`, day);
        pushTransitThemes('流日', `${day.date}-${day.pillar}`, day);
      }
      for (const hour of section.flowHours?.hours ?? []) {
        push(`hour-${hour.beginsAt}`, section.section, '流时',
          `${hour.beginsAt} ${hour.pillar}（${hour.tenGod}）：${hour.summary ?? ''}；与流日：${hour.toDay?.summary ?? hour.toDay?.reason ?? hour.toDay?.status ?? '待核'}；与流年：${hour.toYear?.summary ?? hour.toYear?.reason ?? hour.toYear?.status ?? '待核'}`, null);
        pushTransitRules('流时', hour.beginsAt, hour);
        pushTransitThemes('流时', hour.beginsAt, hour);
      }
    }
    if (section.section === '门派分歧') {
      for (const row of section.items ?? []) push('diverge-' + row.item, section.section, '分歧', `${row.item}：${row.detail}`, null);
    }
    if (section.section === '古籍依据') {
      // 本节是登记表，不是论断：只把「本书引了哪些书、哪些篇」交给模型照录，
      // 不许它据书名自行发挥书中的说法。
      for (const entry of section.byBook ?? []) {
        const chapters = entry.chapters.map(item => item.chapter).filter(Boolean);
        // 作者与版本一并交给模型：否则它引用时只能写书名，或凭记忆补作者，后者正是虚构出处。
        const registry = entry.registry;
        const editions = registry?.found
          ? registry.editions.map(item => `${item.author ?? '作者题署待考'}·${item.edition ?? '版本待核'}`).join('；')
          : '本书未在 catalog 登记，作者与版本无从列出';
        push(`source-${entry.book}`, section.section, '引用书目',
          `《${entry.book}》${chapters.join('、')}｜${editions}`, null);
      }
    }
    if (section.section === '不确定性与待核实') {
      for (const line of section.items ?? []) push('uncertain-' + items.length, section.section, '待核实', line, null);
    }
    if (['事业财运', '婚姻感情', '学业专题'].includes(section.section)) {
      for (const key of ['career', 'wealth', 'marriage', 'children', 'study', 'parents', 'people']) {
        for (const finding of section[key]?.findings ?? []) {
          if (finding.kind === '缺') continue;
          push(`${key}-${finding.id}`, section.section, '专题·' + section[key].name, finding.text, finding.source);
        }
        // 专题第五层：岁运。此前只送 findings，模型看不到该专题主星临运临年的情形，
        // 于是所有专题都只能据原局立论，与「五层取材」名实不符。
        const topicLuck = section[key]?.luck;
        if (topicLuck?.status === 'ok') {
          for (const row of topicLuck.rows) {
            push(`${key}-luck-${row.scope}-${row.pillar}`, section.section, '专题岁运·' + section[key].name,
              `${row.scope} ${row.pillar}（${row.tenGod}）${row.years ?? ''}${row.touch ? '；' + row.touch : '；未触及用神'}`,
              null);
          }
        } else if (topicLuck?.status === 'no_meeting' || topicLuck?.status === 'unavailable') {
          push(`${key}-luck-none`, section.section, '专题岁运·' + section[key].name, topicLuck.reason, null);
        }
      }
    }
  }
  return { items, sections: report.sections.map(item => ({ section: item.section, status: item.status })) };
}

const SYSTEM_PROMPT = [
  '你只做一件事：按给定的报告章节，从本地条目选择阅读重点，再按阅读顺序列出条目 id。',
  '硬性规则：',
  '1. 只能使用给定条目里已有的内容，不得新增任何命理判断、规则、古籍、命例或结论。',
  '2. 每段返回 citations 列表。报告正文由本地引擎材料填充，不需要你写断语或转述。',
  '3. 条目里写「不成立」「未定」「分歧」「待核实」的，解读中必须照样说明，不得省略、不得改写为肯定结论。',
  '3a. source.textLayerStatus 为 unadjudicated 时，只能称电子录文或待核引文，不得称已校定的作者正文；版本、层级、定位不得凭记忆补写。',
  '4. 不得把不同用神体系的结论合并成一个用神，也不得投票取多；有分歧就并列。',
  '5. 不得出现「必定」「注定」等绝对断语；古籍原句引用时照录。',
  '6. 若某节条目为空，直接写「本节无可用条目」，不得自行发挥。',
  '7. 格局高低未定只限制等级结论；仍须根据已有条目组织全盘、分法喜忌、岁运作用与事项候选，不得把高低未定写成整盘无法分析。',
  '8. 条件性事项候选只表示可观察的事情范围，必须保留时间层级、条件和未决之处；不得升级为一定发生、升职、发财、结婚、离婚或考试通过等结果。项目事项映射不得冒称古籍原文。',
  '9. 基础格名已识别与成败、高低未定可以同时成立；先说明已知月令格名和取用结构，再单列争议，不得把成败未定写成没有取出格局。',
  '10. 格局、扶抑、调候的喜忌各有条件。转述分歧时说明分别为何；调候候选、条文里的条件性忌语和无资料的情况都应保留原状态。',
  '只返回 JSON：{"sections":[{"section":"给定节名","citations":["条目id"]}],"missing":["缺依据的节名"]}。',
].join('\n');

/**
 * 生成 DeepSeek 解读。
 * @returns {status:'ok'|'local_only'|'missing_key'|'unavailable'|'invalid_response', ...}
 */
export async function buildBaziReportReading({ report, question }, {
  apiKey = process.env.DEEPSEEK_API_KEY?.trim(),
  model = process.env.DEEPSEEK_MODEL?.trim() || 'deepseek-chat',
  fetchImpl = globalThis.fetch,
  timeoutMs = 20000,
} = {}) {
  const local = reportToText(report);
  if (report?.status !== 'ok' && !(INDEPENDENT.has(report?.school) && report.status !== 'invalid_input'
      && report.sections?.length)) {
    return { status: 'invalid_report', localText: local, narrative: null };
  }
  const evidence = buildEvidence(report);
  const base = { localText: local, evidenceCount: evidence.items.length };

  if (!apiKey) return { status: 'missing_key', ...base, narrative: null };
  if (evidence.items.length === 0) return { status: 'local_only', ...base, narrative: null, reason: '报告无可引用条目。' };

  const payload = {
    school: report.school ?? 'ziping',
    sections: evidence.sections,
    items: evidence.items.map(({ id, section, kind, text, source }) => ({
      id, section, kind, text,
      source: source ? {
        book: source.book, chapter: source.chapter,
        locator: source.locator, edition: source.edition,
        textLayerStatus: source.textLayerStatus,
        textLayerNote: source.textLayerNote,
        quote: source.quote,
      } : null,
    })),
    ...(question ? { question } : {}),
  };

  let response;
  try {
    response = await fetchImpl(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model,
        max_tokens: 3000,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: JSON.stringify(payload) },
        ],
      }),
    });
  } catch {
    return { status: 'unavailable', ...base, narrative: null };
  }
  if (!response.ok) return { status: 'unavailable', ...base, narrative: null };

  let body;
  try {
    body = await response.json();
  } catch {
    return { status: 'invalid_response', ...base, narrative: null };
  }
  const choice = body?.choices?.[0];
  if (choice?.finish_reason !== 'stop') return { status: 'invalid_response', ...base, narrative: null };

  let parsed;
  try {
    parsed = JSON.parse(choice.message?.content);
  } catch {
    return { status: 'invalid_response', ...base, narrative: null };
  }
  if (!Array.isArray(parsed?.sections)) return { status: 'invalid_response', ...base, narrative: null };

  // 校验：只允许引用已提供的 id；引用不到的句子整段作废（不改写、不猜测）。
  const known = new Map(evidence.items.map(item => [item.id, item]));
  const sectionNames = new Set(evidence.sections.map(item => item.section));
  const problems = [];
  const narrative = [];
  for (const entry of parsed.sections) {
    const name = typeof entry?.section === 'string' ? entry.section : null;
    if (!name || !sectionNames.has(name)) { problems.push('条目结构不合规或章节不在本地报告'); continue; }
    const cited = Array.isArray(entry.citations) ? entry.citations
      : typeof entry.text === 'string' ? [...entry.text.matchAll(/\[([^\]]+)\]/g)].map(match => match[1]) : [];
    const unknown = cited.filter(id => typeof id !== 'string' || !known.has(id));
    if (unknown.length) { problems.push(`${name} 引用了不存在的条目：${unknown.join('、')}`); continue; }
    if (!cited.length) {
      if (entry.text === '本节无可用条目' && !evidence.items.some(item => item.section === name)) continue;
      problems.push(`${name} 未标注任何依据`);
      continue;
    }
    const citations = [...new Set(cited)];
    narrative.push({ section: name, text: citations.map(id => `${known.get(id).fullText} [${id}]`).join('\n'), citations });
  }
  if (problems.length) {
    return { status: 'invalid_response', ...base, narrative: null, problems };
  }
  if (narrative.length === 0) return { status: 'invalid_response', ...base, narrative: null };

  return {
    status: 'ok',
    ...base,
    narrative,
    missing: evidence.sections.filter(section => !evidence.items.some(item => item.section === section.section)).map(item => item.section),
    note: '模型仅选择阅读重点及顺序，显示文字由本地证据直接生成。',
  };
}
