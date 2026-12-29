import { buildBaziReading } from '../../services/api/bazi-reading.mjs';
import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boneWeight, studyChart } from '../../packages/bazi/natal-study-trial.mjs';
import { buildPillarDiagram } from '../../packages/bazi/pillar-diagram.mjs';
import { previewShensha } from '../../packages/bazi/shensha-trial.mjs';
import { previewTransitShensha } from '../../packages/bazi/shensha-transit.mjs';
import { annotateShenshaHit, loadShenshaIndex } from '../../packages/bazi/shensha-index.mjs';
import { classicsArchive, classicsLibrary, readClassicsPage } from '../../packages/bazi/classics-library.mjs';
import { calculateChart } from '../../packages/bazi/index.mjs';
import { describePillarPair } from '../../packages/bazi/trial-chart.mjs';
import { listFlowMonths, listFlowDays, listFlowHours, listFlowHoursWithin } from '../../packages/bazi/flow-trial.mjs';
import { buildChartChain } from '../../packages/bazi/chart-chain.mjs';
import { alternativeFormationLines, buildReport, rankArticleLines, reportToText } from '../../packages/bazi/report.mjs';
import { userReportToText } from '../../packages/bazi/integrated-report.mjs';
import { generateUserReportReading } from '../../services/api/user-report-reading.mjs';
import { analyzeFlowMonths, analyzeFlowDays, analyzeFlowHours } from '../../packages/bazi/luck-analysis.mjs';
import { buildBaziReportReading } from '../../services/api/bazi-report-reading.mjs';
import { comparePatternMethods, resolvePatternByRoot } from '../../packages/bazi/pattern.mjs';
import {
  loadCases, casesByCategory, casesByBook, casesByRecordedPattern,
  getCase, blindInput, replayCase, replayAll, recordFeedback,
} from '../../packages/bazi/case-library.mjs';
import { resolvePattern } from '../../packages/bazi/pattern.mjs';
import { judgeStrength } from '../../packages/bazi/strength.mjs';
import { hiddenStems } from '../../packages/bazi/stem-branch.mjs';
import { judgePatternQuality } from '../../packages/bazi/pattern-quality.mjs';
import { listNatalRelations } from '../../packages/bazi/relations-trial.mjs';
import { resolveUseGods } from '../../packages/bazi/use-god.mjs';

/**
 * 就地解出「本盘已判定的格局、旺衰、成败、用神」，供流月/流日/流时判断触及。
 * 与 report.mjs 的取法一致：格名以 resolvePattern 为准，旺衰以 judgeStrength 为准，
 * 成败只按该格所列条件核，用神八法并列不合并。
 */
function buildFlowContext(pillars, options = {}) {
  if (!pillars?.day?.stem) return {};
  const layers = layerPillars(options);
  try {
    const patternOptions = options.patternOptions ?? {};
    const resolved = resolvePattern(pillars, patternOptions);
    // 缺藏干表时 judgeStrength 会拒判（returns undetermined）。此前这里只传 dayInMonth，
    // 旺衰恒为未定，致扶抑一法永远不适用。现与 report.mjs 同口径显式传表。
    const strength = judgeStrength(pillars, {
      branchHidden: branch => hiddenStems(branch, patternOptions.hiddenRule),
      dayInMonth: options.dayInMonth,
    });
    const formation = {
      ...(resolved.patternStatus ?? {}),
      patternResolutionStatus: resolved.status ?? null,
      patternCandidate: resolved.patternCandidate ?? null,
      patternExistence: resolved.patternExistence ?? null,
    };
    const quality = resolved.pattern
      ? judgePatternQuality(resolved.pattern, resolved.facts, listNatalRelations(pillars),
        { formation, strength })
      : null;
    const useGods = resolveUseGods(pillars, { strength, patternOptions });
    return { pattern: resolved.pattern, quality, useGods,
      outerPatternReview: resolved.outerPatternReview, hiddenRule: patternOptions.hiddenRule, ...layers };
  } catch {
    // 语境解不出时退回空语境：触及为零，不臆造。层级干支仍照传，
    // 因为「月与运年的作用」不依赖本盘格局，丢它等于凭空少一层。
    return { ...layers };
  }
}

const STEMS_TEXT = [...'甲乙丙丁戊己庚辛壬癸'];
const BRANCHES_TEXT = [...'子丑寅卯辰巳午未申酉戌亥'];

/**
 * 由干支字符串（'丙辰'）或 {stem,branch} 归一为 {stem,branch}；认不出返回 null。
 * 层级关系缺一层就必须标缺，不能拿别层的干支顶上。
 */
function layerPillar(value) {
  if (!value) return null;
  if (typeof value === 'string' && value.length >= 2) {
    const stem = value[0];
    const branch = value[1];
    // 只认真正的干支。界面「交运前」一行的大运列写的是「小运」二字，
    // 若照单全收，下游会把「小」当干、「运」当支去查五行，查不到便抛错。
    if (!STEMS_TEXT.includes(stem) || !BRANCHES_TEXT.includes(branch)) return null;
    return { stem, branch };
  }
  if (typeof value === 'object' && value.stem && value.branch) {
    if (!STEMS_TEXT.includes(value.stem) || !BRANCHES_TEXT.includes(value.branch)) return null;
    return { stem: value.stem, branch: value.branch };
  }
  return null;
}

/** 公元 4 年为甲子：由公历年直推年柱，与界面流年表同一算法。 */
function pillarOfYear(year) {
  const value = Number(year);
  if (!Number.isInteger(value)) return null;
  return {
    stem: STEMS_TEXT[((value - 4) % 10 + 10) % 10],
    branch: BRANCHES_TEXT[((value - 4) % 12 + 12) % 12],
  };
}

/**
 * 取流月/流日/流时各自的上层干支。
 *
 * 流月：所在大运（界面所选那一运）+ 所在流年（由公历年直推）。
 * 流日：另加所在流月。流时：另加所在流日。
 * 界面能给的直接传（大运、月、日），给不了的按公历年推——年柱本可直推，
 * 不传只是漏算一层，不是「无从得知」。
 */
function layerPillars(options = {}) {
  // 流时只传日期，年份得从 'YYYY-MM-DD' 里取；不取就等于时层永远缺「年」一层。
  const fromDate = typeof options.date === 'string' ? Number(options.date.slice(0, 4)) : null;
  return {
    luckPillar: layerPillar(options.luckPillar),
    yearPillar: layerPillar(options.yearPillar)
      ?? pillarOfYear(options.year ?? options.flowYear ?? fromDate),
    monthPillar: layerPillar(options.monthPillar),
    dayPillar: layerPillar(options.dayPillar),
  };
}

const store = process.argv[2] ?? fileURLToPath(new URL('../../data/personal/charts/', import.meta.url));
const idPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const pathFor = id => join(store, id + '.json');

function fail(message) { throw new Error(message); }

async function load(id) {
  if (!idPattern.test(id)) fail('命盘编号无效。');
  return JSON.parse(await readFile(pathFor(id), 'utf8'));
}

async function list() {
  let paths;
  try { paths = await readdir(store); }
  catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const charts = await Promise.all(paths.filter(path => path.endsWith('.json') && idPattern.test(path.slice(0, -5)))
    .map(async path => {
      try {
        const { id, name, updatedAt } = await load(path.slice(0, -5));
        return { id, name, updatedAt };
      } catch {
        return { id: path.slice(0, -5), name: '（档案无法读取）', updatedAt: '' };
      }
    }));
  return charts.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function readChart(draft) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(draft?.date ?? '');
  if (!match) fail('出生日期格式有误。');
  const [, year, month, day] = match;
  const calculated = calculateChart({
    date: {
      calendar: draft.calendar ?? 'gregorian', year: +year, month: +month, day: +day,
      ...(draft.calendar === 'lunar' ? { leapMonth: draft.leapMonth === true } : {}),
    },
    time: draft.timeUnknown ? { kind: 'unknown' } : { kind: 'exact', value: draft.time },
    timeZone: 'Asia/Shanghai',
    ...(draft.longitude == null ? {} : { longitude: draft.longitude }),
  }, { ruleVersion: draft.rule, luck: { sex: draft.sex, method: 'second-v1' } });
  if (!['ok', 'ambiguous_birth_time'].includes(calculated.status)) {
    if (calculated.status === 'invalid_input') {
      if (calculated.issues.some(issue => issue.code === 'invalid_lunar_day_or_month')) {
        fail('这年没有该闰月，或日期超过了农历当月天数。');
      }
      fail('请检查出生日期和时间。');
    }
    fail('请选择试算规则，并使用 1992–2099 年之间的出生日期。');
  }
  return calculated;
}

async function save({ id, draft, note }) {
  const name = draft?.name?.trim();
  if (!name || name.length > 80) fail('请输入 1–80 字的姓名或别名。');
  if (typeof note !== 'string' || note.length > 20000) fail('笔记最多支持 20,000 字。');
  const input = {
    name, date: draft.date, time: draft.timeUnknown ? null : draft.time, timeUnknown: draft.timeUnknown === true, sex: draft.sex, rule: draft.rule,
    calendar: draft.calendar ?? 'gregorian', leapMonth: draft.calendar === 'lunar' && draft.leapMonth === true,
    longitude: draft.longitude ?? null,
  };
  const prior = id ? await load(id) : null;
  const previous = prior && { calendar: 'gregorian', leapMonth: false, timeUnknown: false, longitude: null, ...prior.input };
  const sameInput = previous && Object.keys(input).every(key => previous[key] === input[key]);
  const now = new Date().toISOString();
  const record = {
    id: sameInput ? prior.id : randomUUID(),
    name,
    input,
    result: sameInput ? prior.result : readChart(input),
    note,
    createdAt: sameInput ? prior.createdAt : now,
    updatedAt: now,
  };
  await mkdir(store, { recursive: true });
  const temp = join(store, '.' + randomUUID() + '.tmp');
  try {
    await writeFile(temp, JSON.stringify(record, null, 2) + '\n', { flag: 'wx' });
    await rename(temp, pathFor(record.id));
  } finally {
    await rm(temp, { force: true });
  }
  return record;
}

try {
  let requestText = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) requestText += chunk;
  const request = JSON.parse(requestText.replace(/^\uFEFF/, ''));
  let value;
  switch (request.action) {
    case 'baziReading': value = await buildBaziReading(request); break;
    case 'calculate': value = readChart(request.draft); break;
    case 'natalDetails':
      value = {
        shensha: previewShensha(request.pillars, request.sex),
        diagram: buildPillarDiagram(request.pillars, request.details, request.sex),
        study: studyChart(request.pillars, request.details),
        bone: request.boneInputs ? boneWeight(request.boneInputs) : null,
      };
      break;
    case 'transitPillarDetails':
      value = request.periods.map(period => ({
        kind:period.kind, pair:period.pair,
        detail:describePillarPair(period.pair,request.pillars?.day?.stem),
        shensha:previewTransitShensha(request.pillars,[period],request.sex),
      }));
      break;
    case 'transitShensha': value = previewTransitShensha(request.pillars, request.periods, request.sex); break;
    case 'shenshaIndex': value = await loadShenshaIndex(); break;
    case 'shenshaAnnotation': value = annotateShenshaHit(request.hit, await loadShenshaIndex()); break;
    case 'flowMonths': value = listFlowMonths(request.year, request.rule); break;
    case 'flowDays': value = listFlowDays(request.year, request.monthIndex, request.rule); break;
    case 'flowHours':
      value = request.beginsAt && request.endsBefore
        ? listFlowHoursWithin(request.date, request.rule, request.beginsAt, request.endsBefore)
        : listFlowHours(request.date, request.rule);
      break;
    case 'classicsLibrary': value = classicsLibrary(); break;
    case 'classicsArchive': value = classicsArchive(request.sourceId); break;
    case 'readClassicsPage': value = readClassicsPage(request.sourceId, request.file); break;
    case 'chartChain': value = buildChartChain(request.pillars, {
      monthCommandRule: request.monthCommandRule,
      dayInMonth: request.dayInMonth,
      patternOptions: request.patternOptions,
      lowReview: request.lowReview,
    }); break;
    case 'report': value = buildReport(request.pillars, {
      school: request.school,
      birthAt: request.birthAt,
      birthAtThrough: request.birthAtThrough,
      sex: request.sex,
      dayInMonth: request.dayInMonth,
      monthCommandRule: request.monthCommandRule,
      patternOptions: request.patternOptions,
      lowReview: request.lowReview,
      cycles: request.cycles,
      years: request.years,
      // 流月一节须同时有「流月之年」与「流运规则」，缺一即不生成；此前两处未传，
      // 致界面报告恒缺第五层并印「未指定流月之年」，故在此补齐。
      flowYear: request.flowYear,
      flowDate: request.flowDate,
      flowMonthIndex: request.flowMonthIndex,
      ruleVersion: request.ruleVersion,
    }); break;
    case 'userAiReport':
    case 'userReport':
    case 'integratedReport': {
      const report = buildReport(request.pillars, { school: 'integrated', sex: request.sex,
        dayInMonth: request.dayInMonth, monthCommandRule: request.monthCommandRule, patternOptions: request.patternOptions,
        birthAt: request.birthAt, birthAtThrough: request.birthAtThrough, ruleVersion: request.ruleVersion,
        cycles: request.cycles, years: request.years, flowYear: request.flowYear });
      const reading = request.action === 'userAiReport' ? await generateUserReportReading(report, {
        provider: request.provider,
        apiKey: request.apiKey ?? process.env.DEEPSEEK_API_KEY,
        model: request.model?.trim() || (request.provider === 'deepseek' ? process.env.DEEPSEEK_MODEL?.trim() : undefined),
      }) : null;
      value = { report, text: request.action === 'integratedReport' ? reportToText(report) : reading?.text ?? userReportToText(report),
        ...(reading ? { aiStatus: reading.status } : {}) };
      break;
    }
    case 'reportText': value = { text: reportToText(buildReport(request.pillars, {
      school: request.school,
      birthAt: request.birthAt,
      birthAtThrough: request.birthAtThrough,
      sex: request.sex,
      dayInMonth: request.dayInMonth,
      monthCommandRule: request.monthCommandRule,
      patternOptions: request.patternOptions,
      lowReview: request.lowReview,
      cycles: request.cycles,
      years: request.years,
      flowYear: request.flowYear,
      flowDate: request.flowDate,
      flowMonthIndex: request.flowMonthIndex,
      ruleVersion: request.ruleVersion,
    })) }; break;
    case 'reportReading': {
      const report = buildReport(request.pillars, {
        school: request.school,
        birthAt: request.birthAt,
        birthAtThrough: request.birthAtThrough,
        sex: request.sex,
        dayInMonth: request.dayInMonth,
        monthCommandRule: request.monthCommandRule,
        patternOptions: request.patternOptions,
        lowReview: request.lowReview,
        cycles: request.cycles,
        years: request.years,
        flowYear: request.flowYear,
        flowDate: request.flowDate,
        flowMonthIndex: request.flowMonthIndex,
        ruleVersion: request.ruleVersion,
      });
      value = await buildBaziReportReading({ report, question: request.question }, {
        apiKey: request.apiKey ?? process.env.DEEPSEEK_API_KEY?.trim(),
        model: request.model ?? (process.env.DEEPSEEK_MODEL?.trim() || 'deepseek-chat'),
      });
      break;
    }
    // 取格两法并列：主法依月令藏干，第二法依四柱根气，不合并。
    case 'patternMethods': value = comparePatternMethods(request.pillars, request.patternOptions); break;
    case 'patternByRoot': value = resolvePatternByRoot(request.pillars, request.patternOptions); break;
    // 格局高低：与成败不同轴，只判有情无情、有力无力四类事实。
    case 'patternRank': {
      const chain = buildChartChain(request.pillars, {
        monthCommandRule: request.monthCommandRule,
        dayInMonth: request.dayInMonth,
        patternOptions: request.patternOptions,
        lowReview: request.lowReview,
      });
      const step = chain.steps.find(item => item.step === '格局高低');
      value = step ? { ...step, articleLines: rankArticleLines(step.result.articleEvidence),
        alternativeLines: alternativeFormationLines(step.alternativeJudgments) } : null;
      break;
    }
    // 案例库：只读检索、盲测输入、回放比对；反馈单独走 caseFeedback。
    case 'cases': {
      if (request.category) value = await casesByCategory(request.category);
      else if (request.book) value = await casesByBook(request.book);
      else if (request.pattern) value = await casesByRecordedPattern(request.pattern);
      else if (request.id) value = await getCase(request.id);
      else value = (await loadCases()).cases;
      break;
    }
    case 'caseBlind': {
      // 参数名两种都认：界面传 id，脚本与测试惯用 caseId，只认一个必踩空。
      const record = await getCase(request.id ?? request.caseId);
      value = record ? blindInput(record, request.question) : { status: 'unknown_case' };
      break;
    }
    case 'caseReplay': {
      const record = await getCase(request.id ?? request.caseId);
      value = record ? await replayCase(record, request.options) : { status: 'unknown_case' };
      break;
    }
    case 'caseReplayAll': value = await replayAll(request.options); break;
    case 'caseFeedback': value = await recordFeedback(request.entry); break;
    // 流月/流日/流时：只列引动与触及，不判吉凶。
    // 触及须按本盘已判定的格局与用神算，故在此处就地解出语境，不由调用方传。
    case 'flowAnalysisMonths': {
      value = analyzeFlowMonths(request.pillars, request.year, request.rule,
        request.context ?? buildFlowContext(request.pillars, request));
      break;
    }
    case 'flowAnalysisDays': {
      value = analyzeFlowDays(request.pillars, request.year, request.monthIndex, request.rule,
        request.context ?? buildFlowContext(request.pillars, request));
      break;
    }
    case 'flowAnalysisHours': {
      value = analyzeFlowHours(request.pillars, request.date, request.rule,
        request.context ?? buildFlowContext(request.pillars, request));
      break;
    }
    case 'list': value = await list(); break;
    case 'load': value = await load(request.id); break;
    case 'save': value = await save(request); break;
    default: fail('未知操作。');
  }
  process.stdout.write(JSON.stringify({ ok: true, value }));
} catch (error) {
  process.stdout.write(JSON.stringify({ ok: false, error: error.message }));
}
