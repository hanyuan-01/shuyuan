---
name: shuyuan-bazi
description: 通过本机枢元排八字，用四派综合结果解读原局、大运和所选流年。用户给出生资料和年份，或要求用枢元分析性格、家庭、配偶、学业与岁运时使用。
---

# 枢元八字解读

先运行枢元引擎取得证据，再由 DSH 当前模型撰写解读。请以 Skill 所在的八字模块为工作目录。以下是 PowerShell 调用形式，把示例值换成用户资料。

```powershell
@{ calendar = 'lunar'; date = '2000-06-18'; leapMonth = $false; hourBranch = 'you'; sex = 'female'; year = 2027 } |
  ConvertTo-Json -Compress | node './.dsh/skills/shuyuan-bazi/scripts/read-chart.mjs'
```

- `calendar` 填 `gregorian` 或 `lunar`，`date` 填 `YYYY-MM-DD`。农历用 `leapMonth` 标记是否为闰月。未指出闰月时按普通月，若存在会改变排盘的歧义则先确认。`sex` 填 `male` 或 `female`，用于传统大运顺逆和伴侣星口径。`year` 填用户所问流年。
- 有出生钟点就用 `time`，格式 `HH:mm` 或 `HH:mm:ss`。只有时辰时用 `hourBranch`，按 `zi chou yin mao chen si wu wei shen you xu hai` 录入。子时需要确认早子或晚子对应的钟点。时间未知用 `timeUnknown = $true`。用户明确提供经度时可传 `longitude`。
- 检查返回的 `ok`。失败时说明具体错误。追问另一年要重新运行。报告中注明时辰中点或缺时柱对结果的限制。

先用 `chart` 核对四柱、年份和大运，从 `reading.topics` 找原局四专题、流年和本年事项，再从 `reading.evidence` 读取证据、反证和原局引用。写清原局判断适用的情境、岁运触及的具体干支或宫位、作用方向及反证。运岁方向有分歧时分开讲。每个关键判断用本次真实编号 `[依据 n]`。

区分家庭支持形式和实际家境，区分伴侣相处倾向和具体人物画像。引擎缺少证据的收入、职业、外貌、学历、日期、确定事件等，说明还缺什么条件。报告交付给用户，原始 JSON 只作依据。
