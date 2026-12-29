// 案例库读取与回放。案例只登记，不自动改规则：本模块只做三件事——
// 取盘、把盘送进解盘链、把链上的结论与古籍原载结论并列给人看。
// 任何「反馈」都写到 feedback-pending.json，必须经人审核才可能影响知识库或规则版本。
import { readFile, writeFile, mkdir, rename, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolvePattern } from './pattern.mjs';
import { buildChartChain } from './chart-chain.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const CATALOG_PATH = join(here, '..', '..', 'knowledge', 'cases', 'catalog.json');
export const FEEDBACK_PATH = join(here, '..', '..', 'knowledge', 'cases', 'feedback-pending.json');

// 待审核库的落点。正式运行时就是 knowledge/cases/feedback-pending.json；
// 测试与批量演练必须改到临时目录，否则每跑一次回归就往正式待审核区堆一条，
// 久而久之把「待审核」变成测试垃圾场——人再也分不清哪条是真人提的。
// 故：显式传入优先于环境变量，环境变量优先于默认路径。
export function resolveFeedbackPath(options = {}) {
  if (options.storePath) return options.storePath;
  const fromEnv = process.env.SHUYUAN_FEEDBACK_PATH;
  if (fromEnv && fromEnv.trim()) return fromEnv.trim();
  return FEEDBACK_PATH;
}

export const CASE_SOURCES = {
  // 书籍出处：案例的 book 字段须能在此查到可回查的来源。
  子平真诠: {
    origin: 'https://changxianyi.com/guji/ziping/wz-20260914/',
    edition: '常先易古籍书库电子参考本 wz-20260914',
    chapters: 'chapter-001 至 chapter-048，本地归档于 knowledge/classics/sources/ziping-wz/',
    note: '正格各篇（032/034/036/038/040/042/044/046）载有命例，原书未逐字写格名。',
  },
  渊海子平: {
    origin: 'knowledge/classics/sources/yuanhai.txt',
    edition: '本地归档电子参考本（维基文库系统）',
    chapters: '按「== 篇名 ==」分篇，行号可定位',
    note: '〈论七杀〉〈论正财〉〈论偏财〉〈论阳刃〉〈论日刃〉等篇载有命例。',
  },
  categoryNote: {
    classical_original: '古籍正文直接载有该盘与该判断，出处可回查。',
    classical_commentary: '注家或评注者所加，非原文正文。',
    public_practice: '公开出版物或网络公开命例。',
    teaching_inference: '为说明规则而构造，不对应真实人物。',
    user_own: '用户提供的命盘。',
    blind_eval: '只给四柱与待问事项，答案另存。',
  },
  reviewPolicy: '审核状态为 pending_review 的案例，不得作为「已验证成功案例」引用，也不得据此修改正式规则。',
};

let cache = null;

/** 读案例库（进程内缓存）。 */
export async function loadCases() {
  if (cache) return cache;
  const raw = await readFile(CATALOG_PATH, 'utf8');
  cache = JSON.parse(raw);
  return cache;
}

/** 重置缓存，供测试与重跑使用。 */
export function resetCaseCache() {
  cache = null;
}

/** 按分类取案例。 */
export async function casesByCategory(category) {
  const catalog = await loadCases();
  return catalog.cases.filter(item => item.category === category);
}

/** 按书名取案例。 */
export async function casesByBook(book) {
  const catalog = await loadCases();
  return catalog.cases.filter(item => item.source.book === book);
}

/** 按古籍所记格名取案例。 */
export async function casesByRecordedPattern(patternName) {
  const catalog = await loadCases();
  return catalog.cases.filter(item => (item.recorded.pattern ?? '').startsWith(patternName));
}

/** 取单条。 */
export async function getCase(id) {
  const catalog = await loadCases();
  return catalog.cases.find(item => item.id === id) ?? null;
}

/**
 * 盲测输入：只给四柱与待问事项，绝不含古籍结论、格名、批注。
 * 这是「不得把评测答案泄漏到盲测输入」这条要求的实现处。
 */
export function blindInput(record, question) {
  if (!record) return { status: 'unknown_case' };
  return {
    caseId: record.id,
    pillars: record.pillars,
    missingPillars: record.missingPillars,
    sex: record.sex,
    question: question ?? null,
    note: '盲测输入只含四柱与待问事项；答案另存于案例库，不随输入下发。',
  };
}

/** 四柱是否齐（缺柱的盘只能比格局方向，不能比旺衰与岁运）。 */
function completeness(pillars) {
  const missing = ['year', 'month', 'day', 'hour'].filter(key => !pillars[key]);
  return { complete: missing.length === 0, missing };
}

/**
 * 回放一条案例：把盘送进解盘链与取格，与本库登记的格名并列。
 * 只报「同/异/不可比」，不给「谁对」——古籍分歧不私定。
 */
export async function replayCase(record, options = {}) {
  if (!record) return { status: 'unknown_case' };
  const { pillars } = record;
  const { complete, missing } = completeness(pillars);
  if (!pillars.day || !pillars.month) {
    return {
      status: 'not_comparable',
      caseId: record.id,
      reason: '缺日柱或月柱，无法进入取格流程。',
      missing,
    };
  }
  const playable = {};
  for (const key of ['year', 'month', 'day', 'hour']) {
    if (pillars[key]) playable[key] = pillars[key];
  }
  const pattern = resolvePattern(playable, options.patternOptions);
  const chain = buildChartChain(playable, {
    monthCommandRule: options.monthCommandRule,
    dayInMonth: options.dayInMonth,
    patternOptions: options.patternOptions,
  });
  const recordedName = record.recorded.pattern;
  // resolvePattern 成功时 status 为 'resolved'（另有 'undetermined' 等），此处按是否有 pattern 判。
  const resolvedName = pattern.pattern?.name ?? null;
  // 「本格名」与「用神名」两层并比：古书分篇所据者多为月令本格，
  // 而透出变化后实际取用之神可与本格异名（见 pattern.mjs 中 baseName/useName 注释）。
  const baseName = pattern.pattern?.baseName ?? null;
  const useName = pattern.pattern?.useName ?? resolvedName;
  let verdict = 'undetermined';
  if (!recordedName || !resolvedName) verdict = 'undetermined';
  // 古书格名常带括注（如「七杀格」记作「七煞格」、「正财格」记作「财格」），
  // 故用「包含或互含」判定同名，避免因用字差异误报为分歧。
  else if (pattern.pattern?.changed && samePatternName(useName, recordedName)) verdict = 'agree';
  // 用神名不同而本格名相同：原文按本格分篇，本库按用神取格，属「名异实同」，
  // 须单列，不得算作 agree（会掩盖取用变化），也不得算作 differ（会掩盖实际一致）。
  else if (pattern.pattern?.changed && baseName && samePatternName(baseName, recordedName)) verdict = 'agree_by_base';
  else if (pattern.pattern?.changed) verdict = 'differ_by_change';
  else if (samePatternName(resolvedName, recordedName)) verdict = 'agree';
  else verdict = 'differ';

  return {
    status: 'ok',
    caseId: record.id,
    label: record.label,
    verdict,
    // 比对的性质必须写明：原书只把命例归在某篇之下，格名是本库据篇题推得的。
    // 所以 agree 只证明「本库算法与本人对篇题的读法一致」，不等于「与原书结论一致」。
    comparison: {
      basis: record.recorded.attribution ?? 'unknown',
      chapterTopic: record.recorded.chapterTopic ?? null,
      caveat: record.recorded.attributionNote
        ?? '原书未逐字写格名，比对对象是本库的推断，不是原文原话。',
    },
    recorded: {
      pattern: recordedName,
      school: record.recorded.school,
      quote: record.source.quote,
      chapterTopic: record.recorded.chapterTopic ?? null,
    },
    resolved: {
      pattern: resolvedName,
      baseName,
      useName,
      nameLayer: pattern.pattern?.nameLayer ?? null,
      nameLayerNote: pattern.pattern?.nameLayerNote ?? null,
      changed: pattern.pattern?.changed ?? null,
      useDirection: pattern.pattern?.useDirection ?? null,
      source: pattern.pattern?.source ?? null,
      basis: pattern.pattern?.basis ?? null,
    },
    chain: { status: chain.status, order: chain.order, undetermined: chain.undetermined },
    completeness: { complete, missing },
    patternStatus: pattern.status,
    note: verdict === 'differ'
      ? '本库取格与原载格名不同。两说并列，不判谁对；须人工核对原文条件后记录。'
      : verdict === 'agree_by_base'
        ? `用神已变为${useName}，而月令本格仍为${baseName}；原文按本格分篇，故本格名与原载相同。`
        : null,
  };
}

/** 格名同义判定：煞/杀、偏财/财、正财/财 等用字差异不算分歧。 */
function samePatternName(left, right) {
  // 「杂气」在古书里可前置（杂气正官）也可后置（正官格（杂气）），
  // 位置不同而所指为一格，若不归一，同一格会被判成两说。
  const norm = text => String(text)
    .replace(/煞/g, '杀')
    .replace(/[（(].*?[）)]/g, '')
    .replace(/杂气/g, '')
    .replace(/格$/, '')
    .trim();
  const a = norm(left);
  const b = norm(right);
  if (!a || !b) return false;
  if (a === b) return true;
  // 「财」是正财与偏财的共名，「官」是正官共名：古书作共名时，本库给出细分名不算分歧。
  const generic = { 财: ['正财', '偏财'], 官: ['正官'], 杀: ['七杀'], 印: ['正印', '偏印'], 食: ['食神'] };
  for (const [short, longs] of Object.entries(generic)) {
    if (a === short && longs.includes(b)) return true;
    if (b === short && longs.includes(a)) return true;
  }
  return false;
}

/** 批量回放，给出分布。 */
export async function replayAll(options = {}) {
  const catalog = await loadCases();
  const results = [];
  for (const record of catalog.cases) results.push(await replayCase(record, options));
  const counts = {};
  for (const item of results) counts[item.verdict ?? item.status] = (counts[item.verdict ?? item.status] ?? 0) + 1;

  // 标准答案的来路必须分开计：原文逐字写出格名的，比对的是古籍结论；
  // 据篇题推得的，比对的是本库自己的读法。合成一个比率会把后者冒充成前者。
  const bucket = { explicit_in_text: [], inferred_from_chapter: [], none: [] };
  for (const record of catalog.cases) {
    const kind = record.recorded?.pattern
      ? (record.recorded.attribution ?? 'none')
      : 'none';
    (bucket[kind] ??= []).push(record.id);
  }
  const splitCounts = {};
  for (const [kind, ids] of Object.entries(bucket)) {
    const sub = {};
    for (const id of ids) {
      const item = results.find(entry => (entry.caseId ?? entry.id) === id);
      const verdict = item?.verdict ?? item?.status ?? 'unknown';
      sub[verdict] = (sub[verdict] ?? 0) + 1;
    }
    splitCounts[kind] = { cases: ids.length, verdicts: sub, caseIds: ids };
  }

  // 明确写出这批数字的含义，避免被当成「与古籍原文的一致率」引用。
  return {
    total: results.length,
    counts,
    splitByAttribution: splitCounts,
    meaning: 'agree 指本库算法与本库据篇题推得的格名一致；'
      + '原文命例多数未逐字写格名，故此数字不是「与原文结论的符合率」，'
      + '只能作为「算法与读法是否自洽」的内部检查。',
    attributionWarning: 'splitByAttribution 把标准答案分成两类：'
      + `explicit_in_text ${splitCounts.explicit_in_text?.cases ?? 0} 例（原句逐字写出格名，可比）、`
      + `inferred_from_chapter ${splitCounts.inferred_from_chapter?.cases ?? 0} 例（据篇题推得，不可充当原文结论）、`
      + `none ${splitCounts.none?.cases ?? 0} 例（无格名可记）。`
      + '只有 explicit_in_text 一类的命中率可以称为「与古籍记载相符」；'
      + '其余只能称「与本库读法自洽」，两者不得合并计算。',
    layers: 'agree 按用神名比，agree_by_base 按月令本格名比（用神已变化而本格未变）；'
      + '两者不可相加充作「符合率」——它们比的是同一套推断标签的两层。',
    results,
  };
}

/**
 * 登记反馈：只追加到待审核区，不改案例、不改规则、不改知识库。
 *
 * 写入方式：先写同目录临时文件，再 rename 覆盖。这样即便中途失败，
 * 也不会留下半截 JSON 把待审核区毁掉；同时避开「直接覆写原文件」在
 * Windows 上被其它句柄占用时必失败的情形（原 EPERM）。
 *
 * 失败不吞：写失败按 error.code 分成两类返回，调用方可据此区分
 *   environment_not_writable —— 目录或文件权限/占用问题，属环境障碍；
 *   write_failed               —— 其它异常，属代码或数据问题。
 * 两类都不抛出，但都带原始 code 与路径，便于定位。
 */
const WRITABILITY_CODES = new Set(['EPERM', 'EACCES', 'EBUSY', 'EROFS', 'ENOTDIR', 'ENOENT']);

// 同一类「环境不可写」内部仍有差别，报错文字须分开，否则读的人会去查错地方：
//   EPERM／EACCES —— 权限不足；EBUSY —— 被别的进程占着；
//   EROFS —— 只读卷；ENOTDIR —— 路径中有一段不是目录；ENOENT —— 盘符或上级目录不存在。
const WRITABILITY_REASONS = Object.freeze({
  EPERM: '权限不足，当前用户不可写',
  EACCES: '权限不足，当前用户不可写',
  EBUSY: '文件被其它进程占用，句柄未释放',
  EROFS: '所在卷为只读',
  ENOTDIR: '路径中有一段不是目录',
  ENOENT: '所在盘符或上级目录不存在',
});

// 进程内写队列：串行化「读—改—写」，避免并发登记时互相覆盖。
let writeQueue = Promise.resolve();

/**
 * 把写失败的 error.code 归成两类，供调用方区分「环境不可写」与「代码/数据有问题」。
 * 环境类：权限不足、被占用、只读文件系统、路径不存在或不是目录——这些换个位置或
 * 放掉句柄就能写；其余一律算代码/数据问题，须改代码，不该归咎于环境。
 */
export function classifyWriteFailure(code) {
  return WRITABILITY_CODES.has(code) ? 'environment_not_writable' : 'write_failed';
}

export async function writeJsonAtomic(path, data) {
  const text = `${JSON.stringify(data, null, 2)}\n`;
  const temp = `${path}.tmp-${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(temp, text, 'utf8');
    await rename(temp, path);
  } catch (error) {
    // 临时文件残留会让下次写入再撞一次，尽力清掉；清理失败不影响主错误。
    try { await rm(temp, { force: true }); } catch { /* 忽略 */ }
    const code = error?.code ?? 'unknown';
    return {
      ok: false,
      status: classifyWriteFailure(code),
      code,
      path,
      message: error?.message ?? String(error),
      reason: WRITABILITY_CODES.has(code)
        ? `写入 ${path} 被系统拒绝（${code}）：${WRITABILITY_REASONS[code] ?? '环境不可写'}。此为环境障碍，非数据错误。`
        : `写入 ${path} 失败（${code}）：${error?.message ?? error}。`,
    };
  }
  return { ok: true, path, bytes: Buffer.byteLength(text, 'utf8') };
}

export async function recordFeedback(entry, options = {}) {
  if (!entry?.caseId) return { status: 'invalid_input', reason: '缺 caseId' };
  if (!['agree', 'differ', 'unclear'].includes(entry.verdict)) {
    return { status: 'invalid_input', reason: 'verdict 须为 agree|differ|unclear' };
  }
  // 读—改—写须串行。并发调用时两个调用会各自读到同一版本再各自写回，
  // 后写者覆盖先写者，反馈静默丢失；旧版无任何串行手段，这属于写入流程缺陷，
  // 与权限无关。此处按进程内队列排队，跨进程写仍靠 writeJsonAtomic 的原子替换保完整性。
  const run = () => recordFeedbackQueued(entry, options);
  const result = writeQueue.then(run, run);
  writeQueue = result.then(() => undefined, () => undefined);
  return result;
}

async function recordFeedbackQueued(entry, options = {}) {
  const storePath = resolveFeedbackPath(options);
  const record = await getCase(entry.caseId);
  if (!record) return { status: 'unknown_case' };
  // 案例原文的指纹：写入前后各取一次，供测试与调用方核对「没有改到案例」。
  const caseBefore = JSON.stringify(record);
  let store = { version: '2026-12-06.1', note: '待审核反馈。未审核前不得据此改动规则或知识库。', entries: [] };
  try {
    store = JSON.parse(await readFile(storePath, 'utf8'));
  } catch {
    // 首次写入，用空库；文件存在但内容损坏的情形另记，不当成空库静默覆盖。
    try {
      await readFile(storePath, 'utf8');
      return {
        status: 'corrupt_store',
        reason: `${storePath} 存在但无法解析为 JSON。为避免覆盖既有待审核记录，本次不写入。`,
        path: storePath,
      };
    } catch {
      // 确实没有这个文件，走新建。
    }
  }
  store.entries.push({
    caseId: entry.caseId,
    verdict: entry.verdict,
    note: entry.note ?? null,
    by: entry.by ?? 'unknown',
    at: new Date().toISOString(),
    reviewStatus: 'pending_review',
    appliedToRules: false,
  });
  const written = await writeJsonAtomic(storePath, store);
  if (!written.ok) {
    return {
      ...written,
      entriesAttempted: store.entries.length,
      note: '反馈未落盘，待审核区未改动；案例与规则均未改动。',
    };
  }
  // 回读校验：确认写入的是本次内容，且案例原文未变。
  let reread = null;
  try { reread = JSON.parse(await readFile(storePath, 'utf8')); } catch { reread = null; }
  const caseAfter = JSON.stringify(await getCase(entry.caseId));
  return {
    status: 'recorded',
    pending: reread?.entries?.length ?? store.entries.length,
    path: storePath,
    verified: Boolean(reread) && reread.entries.some(item => item.caseId === entry.caseId
      && item.reviewStatus === 'pending_review' && item.appliedToRules === false),
    caseUnchanged: caseBefore === caseAfter,
    note: '已写入待审核区，规则未改动。',
  };
}
