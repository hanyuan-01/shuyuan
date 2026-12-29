const INCLUDED_SECTIONS = new Set(['本命总览', '原局四个专题', '所选流年', '本年事项']);

export const USER_REPORT_PROMPT = [
  '为枢元的普通用户撰写中文八字解读。用自然的第二人称开篇，直接讲这张盘最值得理解的主线。',
  '先分别解读性格、成长资源、伴侣相处和学习方式。每项从原局专题入手，写清适用场景及会削弱判断的反证。家庭和伴侣的现实身份、职业、收入、外貌只在用户已提供时引用。',
  '按资料支持的程度讲所选年份值得留意的事情，说明具体情境、原因和需要核对的前提。再讲大运与流年如何配合。第一次用命理术语时用一句白话解释。',
  '资料是枢元算好的依据。保持原盘、年份、格局状态和门派分歧。没有依据时缩小结论，避免虚构经历、日期和确定的事件结果。',
  '返回 JSON，格式为 {"sections":[{"title":"短标题","paragraphs":[{"text":"正文段落","citations":["1"]}]}]}。',
  '每段引用真实适用的证据编号。程序统一排版编号，正文只写解读。',
].join('\n');

export function buildUserReportInput(report) {
  if (report?.status !== 'ok' || !report.evidence?.length) return null;
  const topics = report.sections.filter(section => INCLUDED_SECTIONS.has(section.title)).map(section => ({
    title: section.title,
    context: section.introduction,
    evidence: (section.entries ?? []).map(item => item.id),
    groups: (section.groups ?? []).map(group => ({ title: group.title, pending: group.pending,
      evidence: group.entries.map(item => item.id) })),
  }));
  const ids = new Set(topics.flatMap(section => [...section.evidence, ...section.groups.flatMap(group => group.evidence)]));
  return {
    year: report.focusYear, luckPillar: report.luckPillar, luckPeriod: report.luckPeriod, topics,
    evidence: report.evidence.filter(item => ids.has(item.id)).map(item => ({
      id: item.id, school: item.school, title: item.title, summary: item.summary,
      ruleId: item.ruleId, status: item.status, natalEvidenceId: item.natalEvidenceId,
      counterCriteria: item.counterCriteria,
      details: (item.ruleId ? item.details : item.details.slice(0, 8)).map(text => text.slice(0, 400)),
    })),
  };
}

export function formatUserReportReading(parsed, input) {
  const ids = new Set(input.evidence.map(item => item.id));
  if (!Array.isArray(parsed?.sections) || !parsed.sections.length) return null;
  const lines = ['枢元 · AI 命盘解读'];
  for (const section of parsed.sections) {
    if (typeof section?.title !== 'string' || !section.title.trim() || !Array.isArray(section.paragraphs)
      || !section.paragraphs.length) return null;
    lines.push('', `【${section.title.trim()}】`);
    for (const paragraph of section.paragraphs) {
      if (typeof paragraph?.text !== 'string' || !paragraph.text.trim() || /\[依据\s/u.test(paragraph.text)
        || !Array.isArray(paragraph.citations) || !paragraph.citations.length
        || !paragraph.citations.every(id => ids.has(id))) return null;
      lines.push(`${paragraph.text.trim()} ${[...new Set(paragraph.citations)].map(id => `[依据 ${id}]`).join(' ')}`, '');
    }
  }
  return lines.join('\n').trimEnd();
}

const LOCAL_URL = 'http://127.0.0.1:11434';
const DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions';

export async function generateUserReportReading(report, {
  provider, apiKey, model, fetchImpl = globalThis.fetch,
} = {}) {
  const input = buildUserReportInput(report);
  if (!input?.evidence.length) return { status: 'invalid_report' };
  const messages = [
    { role: 'system', content: USER_REPORT_PROMPT },
    { role: 'user', content: JSON.stringify(input) },
  ];
  const request = async (url, options) => {
    const response = await fetchImpl(url, { redirect: 'error', ...options });
    return response.ok ? response.json() : null;
  };
  const post = (body, timeout, headers) => ({
    method: 'POST', signal: AbortSignal.timeout(timeout),
    headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body),
  });
  let content;
  try {
    if (provider === 'deepseek') {
      if (!apiKey?.trim()) return { status: 'missing_key' };
      const answer = await request(DEEPSEEK_URL, post({
        model: model || 'deepseek-chat', max_tokens: 3200, temperature: 0.35,
        response_format: { type: 'json_object' }, messages,
      }, 60000, { Authorization: 'Bearer ' + apiKey.trim() }));
      if (!answer) return { status: 'unavailable' };
      const choice = answer.choices?.[0];
      if (choice?.finish_reason === 'stop') content = choice.message?.content;
    } else if (provider === 'ollama') {
      const list = await request(LOCAL_URL + '/api/tags', { signal: AbortSignal.timeout(3500) });
      const available = (list?.models ?? []).filter(item => typeof item?.name === 'string' && item.size > 0
        && !item.remote_model && !item.remote_host && !/cloud/i.test(item.name));
      const selected = model ? available.find(item => item.name === model || item.name === model + ':latest') : available[0];
      if (!selected) return { status: 'local_model_missing' };
      const info = await request(LOCAL_URL + '/api/show', post({ model: selected.name }, 5000));
      if (!info || info.remote_model || info.remote_host) return { status: 'local_model_missing' };
      const answer = await request(LOCAL_URL + '/api/chat', post({
        model: selected.name, stream: false, format: 'json', messages,
        options: { temperature: 0.35, num_predict: 3200 },
      }, 120000));
      if (!answer) return { status: 'unavailable' };
      if (answer.done && answer.done_reason !== 'length') content = answer.message?.content;
    } else return { status: 'invalid_provider' };
  } catch {
    return { status: 'unavailable' };
  }
  try {
    const text = formatUserReportReading(JSON.parse(content), input);
    return text ? { status: 'ok', text } : { status: 'invalid_response' };
  } catch {
    return { status: 'invalid_response' };
  }
}
