import { readZipingMonth, zipingSchool } from '../../packages/bazi/ziping-reading.mjs';

const schools = new Map([[zipingSchool.id, readZipingMonth]]);

export async function buildBaziReading({ pillars, schoolId, online = false, patternOptions }, {
  apiKey = process.env.DEEPSEEK_API_KEY?.trim(),
  model = process.env.DEEPSEEK_MODEL?.trim() || 'deepseek-flash',
  fetchImpl = globalThis.fetch,
} = {}) {
  const read = schools.get(schoolId);
  if (!read) return { status: 'unsupported_school' };
  const reading = read(pillars, { patternOptions });
  if (reading.status !== 'preliminary') return reading;
  if (!online) return { ...reading, apiStatus: 'offline' };
  if (!apiKey) return { ...reading, apiStatus: 'missing_key' };

  try {
    const response = await fetchImpl('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        model,
        max_tokens: 300,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: '为已核准的子平解读条目选出最值得先读的一条。只返回 JSON，例如 {"highlight":"month-anchor"}，highlight 必须是输入条目 ID。' },
          { role: 'user', content: JSON.stringify(reading.evidence.map(({ id, text }) => ({ id, text }))) },
        ],
      }),
    });
    if (!response.ok) return { ...reading, apiStatus: 'unavailable' };
    const result = (await response.json()).choices?.[0];
    if (result?.finish_reason !== 'stop') return { ...reading, apiStatus: 'invalid_response' };
    let choice;
    try {
      choice = JSON.parse(result.message?.content);
    } catch {
      return { ...reading, apiStatus: 'invalid_response' };
    }
    if (!reading.evidence.some(item => item.id === choice?.highlight)) {
      return { ...reading, apiStatus: 'invalid_response' };
    }
    return { ...reading, apiStatus: 'ok', highlight: choice.highlight };
  } catch {
    return { ...reading, apiStatus: 'unavailable' };
  }
}
