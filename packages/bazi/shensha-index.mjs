import { readFile } from 'node:fs/promises';

const volume3Names = new Map([
  ['論十干祿','禄神'],['論金轝','金舆'],['論驛馬','驿马、攀鞍'],
  ['論天乙貴人','天乙贵人（候选）'],['論三奇','三奇（顺布）'],
  ['論天月徳','月德、月德合、月空、月厌、月煞、岁干德、月干德、天赦日、天喜神、旌德煞、旌钺煞、三公煞'],
  ['論太極貴','太极贵（年干法）、文昌贵（古歌）'],['論學堂詞館','学堂、词馆（纳音法）'],['論徳秀','德秀·德干、德秀·秀干'],
  ['論刼煞亡神','劫煞、亡神'],['亡神十六般','真亡神、真劫煞、旌旗煞、英雄煞、天煞、地煞、岁煞、刑煞、劫头见财、劫头见鬼'],['論羊刃','羊刃、飞刃'],
  ['論空亡','日旬空、截路空亡、四大空亡'],['論元辰','元辰'],
  ['論暗金的煞','暗金的煞、灾煞'],['論六厄','六厄'],['論勾絞','勾煞、绞煞'],
  ['論孤辰寡宿','孤辰、寡宿'],['論天羅地網','天罗、地网（支位候选）'],['論十惡大敗','十恶大败、四废日、天地转日'],
]);
const selectedOtherVolumes = [
  ['02', new Map([
    ['論將星華葢','将星、华盖'], ['論咸池','咸池支位'],
  ])],
  ['05', new Map([
    ['論食神','天厨禄（干支全见）'], ['紅鸞天印','红鸾天印（日时格）'],
  ])],
  ['06', new Map([
    ['魁罡','魁罡日'], ['日貴','日贵候选'], ['日德','日德候选'], ['金神','金神候选'],
    ['八專禄旺',''],
  ])],
];

const volumeNames = { '02': '二', '03': '三', '05': '五', '06': '六', '36': '三十六' };
const archive = new URL('../../knowledge/classics/sources/', import.meta.url);
const searchAliases = new Map([
  ['論學堂詞館','学堂、词馆、魁星、科名'], ['論太極貴','太极贵人、科名星、文昌贵人'],
  ['論天月徳','天德贵人、天德合、月德贵人、天喜'], ['論暗金的煞','暗金的煞、破碎、吟呻、白衣、红煞、灾煞'],
  ['論孤辰寡宿','孤辰寡宿、隔角煞、惆怅煞'], ['論天羅地網','天罗地网'],
  ['論空亡','空亡、天中煞、孤虚、四大空亡、五鬼空亡、截路空亡'],
  ['論勾絞','勾绞、爪牙煞'], ['論元辰','元辰、大耗、毛头星'],
  ['論金轝','金舆、金舆禄'], ['論羊刃','羊刃、阳刃、飞刃、唐符'],
  ['總論諸神煞','诸神煞'], ['論正印','纳音正印'], ['八專禄旺','八专'],
]);

function indexVolume(text, volume, names, includeAll, book = '《三命通会》') {
  const url = text.match(/固定修订：([^\r\n]+)/)?.[1];
  const headings = [...text.matchAll(/^[\u3000 \t]*\{\{SK anchor\|([^}\r\n]+)\}\}/gm)];
  const items = [];
  for (let i=0; i<headings.length; i++) {
    const { 1: title, index } = headings[i];
    if (title.startsWith('三命通') || (!includeAll && !names.has(title))) continue;
    const end = headings[i+1]?.index ?? text.length;
    const active = names.get(title);
    const passage = text.slice(index,end).trim();
    items.push({
      title,
      source: book + '卷' + volumeNames[volume],
      status: active ? '已有部分查法' : '原文可查，规则待核',
      active: active || '',
      aliases: searchAliases.get(title) || '',
      url: url + '#' + title,
      passage,
    });
  }
  return items;
}

export async function loadShenshaIndex() {
  const manifest = JSON.parse(await readFile(new URL('manifest.json', archive), 'utf8'));
  if (manifest.editionScope === 'public-preview' && manifest.pages.length === 0) return [];
  const volumes = [['03', volume3Names, true], ...selectedOtherVolumes];
  const sections = await Promise.all(volumes.map(async ([volume,names,includeAll]) => {
    const text = await readFile(new URL('sanming-' + volume + '.txt', archive), 'utf8');
    const normalized = volume === '03'
      ? text.replace('論空亡{{SK notes|一名天中煞', '\n{{SK anchor|論空亡}}{{SK notes|一名天中煞')
      : text;
    return indexVolume(normalized,volume,names,includeAll);
  }));
  const comparisons = await Promise.all([
    indexComparisonBook('《五行精纪》','wuxing.txt','wuxing'),
    indexComparisonBook('《渊海子平》','yuanhai.txt','yuanhai'),
    indexInlinePassages(),
    indexCalendarPassage(),
    indexVirtuePassages(),
    indexAdditionalNamedStars(),
    readFile(new URL('xieji-36.txt', archive),'utf8').then(raw =>
      indexVolume(raw,'36',new Map([['紅沙','红沙·转神历引法、红沙·别本引法']]),true,'《钦定协纪辨方书》')
        .map(item => ({...item,status:item.active ? '择日异说，可对照查法' : '辨讹篇目，供原文对照'}))),
  ]);
  return [...sections.flat(), ...comparisons.flat()].map(item => ({
    ...item, searchText: normalizeShenshaText(item.title + ' ' + item.aliases),
  }));
}



const traditional = '論學詞館貴羅網廚厭廢轉驛馬華蓋殺絞鉞惡敗陰陽紅鸞醫禄祿轝極關勾徳德刼劫幹干醜丑兇凶長歲運進虛號兩權聲鐵專實應陰錯開';
const simplified  = '论学词馆贵罗网厨厌废转驿马华盖煞绞钺恶败阴阳红鸾医禄禄舆极关勾德德劫劫干干丑丑凶凶长岁运进虚号两权声铁专实应阴错开';
const variants = new Map([...traditional].map((character, i) => [character, simplified[i]]));

export function normalizeShenshaText(text) {
  return [...(text || '')].map(character => variants.get(character) ?? character).join('');
}

const wuxingCrossReads = new Set([
  '華蓋位','劫殺例','天官符','福星貴','太極貴','文昌貴','論亡神',
  '论天乙贵神','天神喜','天印貴人','陰官貴',
]);
const yuanhaiCrossReads = new Set(['论阳刃','论日刃','论日贵','论日德','论魁罡','论金神','论小儿关煞','滚浪桃花','论太岁吉凶','论征太岁','论命细法']);

async function indexComparisonBook(name, file, format) {
  const raw = await readFile(new URL(file, archive), 'utf8');
  const url = raw.match(/固定修订：([^\r\n]+)/)?.[1] ?? '';
  const headings = format === 'wuxing'
    ? [...raw.matchAll(/^==\s*(第[^=\r\n]+卷)\s*==\s*$|^===\s*([^=\r\n]+?)\s*===\s*$|^【([^】\r\n]+)】|^(論亡神|論空亡)(?=[\s林])/gm)]
    : [...raw.matchAll(/^==+\s*([^=\r\n]+?)\s*==+\s*$/gm)];
  let volume = '';
  return headings.flatMap((match, index) => {
    if (format === 'wuxing' && match[1]) { volume = match[1]; return []; }
    const title = format === 'wuxing' ? match[2] ?? match[3] ?? match[4] : match[1];
    if (!title) return [];
    if (format === 'wuxing' && !/^第(?:十三|十四|十五|十六|十七|十八|十九|廿.|廿)卷$/.test(volume) && !wuxingCrossReads.has(title)) return [];
    if (format === 'yuanhai' && !yuanhaiCrossReads.has(title)) return [];
    const active = format === 'wuxing' && volume === '第十三卷'
      ? {福星貴:'福星贵（阎东叟整柱法）',陰官貴:'天官贵（阴官贵歌）'}[title] ?? ''
      : format === 'yuanhai' ? ({论命细法:'阴错阳差（时柱法）',论日刃:'日刃（三日法）'}[title] ?? '') : '';
    return [{
      title, source: name + (format === 'wuxing' ? volume : ''),
      status: active ? '已有部分查法' : '原文对照，规则逐条核验', active, aliases: normalizeShenshaText(title),
      url, passage: raw.slice(match.index,headings[index+1]?.index ?? raw.length).trim(),
    }];
  });
}

async function indexInlinePassages() {
  const passages = [
    ['10','卷十','明六干生子','阴错阳差（日辰法）'],
    ['11','卷十一','更看元辰之歲','元辰（岁运对照）'],
  ];
  const inline = await Promise.all(passages.map(async ([volume, label, term, active]) => {
    const text = await readFile(new URL('sanming-' + volume + '.txt', archive),'utf8');
    const passage = text.split(/\r?\n/).find(line => line.includes(term));
    if (!passage) throw new Error('Missing local classical passage: ' + term);
    return {title:term, active, aliases:active, passage,
      status:'已有部分查法',source:'《三命通会》'+label,url:text.match(/固定修订：([^\r\n]+)/)?.[1]};
  }));
  const text = await readFile(new URL('sanming-03.txt',archive),'utf8');
  const url = text.match(/固定修订：([^\r\n]+)/)?.[1] ?? '';
  const compound = [...text.matchAll(/^[\u3000 \t]*(亡神[^\r\n]{1,9}?)一名([^\r\n]+)$/gm)]
    .map(match => ({
      title:match[1], active:'', aliases:normalizeShenshaText(match[1]), passage:match[0].trim(),
      status:'复合条件待核', source:'《三命通会》卷三', url:url+'#亡神十六般',
    }));
  return [...inline,...compound];
}
async function indexCalendarPassage() {
  const raw = await readFile(new URL('xieji-04.txt',archive),'utf8');
  const lines = raw.split(/\r?\n/).filter(line =>
    line.includes('總要厯曰天醫者') || line.includes('選擇宗鏡曰天喜者'));
  if (lines.length !== 2) throw new Error('天医天喜：校勘段落未定位');
  return [{title:'天医天喜',source:'《钦定协纪辨方书》卷四',status:'择日查法已接入',
    active:'天医、天喜（成日法）',aliases:'天医、天喜、成日',
    url:raw.match(/固定修订：([^\r\n]+)/)?.[1],passage:lines.join('\n\n')}];
}
async function indexVirtuePassages() {
  const raw = await readFile(new URL('xieji-05.txt',archive),'utf8');
  const url = raw.match(/固定修订：([^\r\n]+)/)?.[1];
  const items = [
    ['天道天德·四维异说','術家取天徳之法','天德四维（日支邻支说）、天德四维（日支墓位说）'],
    ['天徳合','天寳歴曰天徳合者','天德合（历例干位）'],
  ];
  return items.map(([title,keyword,active]) => {
    const passage = raw.split(/\r?\n/).find(line => line.includes(keyword));
    if (!passage) throw new Error('卷五原文未定位：'+title);
    return {title,source:'《钦定协纪辨方书》卷五',url,passage,active,aliases:active,status:'择日与四维异说，可对读'};
  });
}
async function indexAdditionalNamedStars() {
  const extracts = [
    ['sanming-03.txt','《三命通会》卷三','淫慾妨害煞','八专、九丑','九醜乃壬子'],
    ['sanming-03.txt','《三命通会》卷三','孤鸞寡鵠煞','孤鸾（卷三列日）','孤鸞寡鵠煞　古歌'],
    ['sanming-12.txt','《三命通会》卷十二','孤鸞日对照','孤鸾','丁巳孤鸞命遇'],
    ['wuxing.txt','《五行精纪》第廿七卷','九醜、八專异文','九丑、八专','九醜乃己酉'],
    ['shenfeng.txt','《神峰通考》','唐符國印引述','国印贵人','清高符印，须知冠冕以乘轩'],
  ];
  const indexed = await Promise.all(extracts.map(async ([file,source,title,alias,token]) => {
    const raw = await readFile(new URL(file,archive),'utf8');
    const lines = raw.split(/\r?\n/);
    const at = lines.findIndex(line => line.includes(token));
    if (at < 0) throw new Error('Local excerpt not found: ' + token);
    const passage = title === '唐符國印引述' || title === '九醜、八專异文'
      ? lines.slice(at,at+12).join('\n').trim() : lines[at];
    const active = title === '淫慾妨害煞' || title === '孤鸞寡鵠煞' ? alias : '';
    return {source,title,aliases:alias,active,status:active ? '已有部分查法' : '古籍原文对照',
      url:raw.match(/固定修订：([^\r\n]+)/)?.[1],passage};
  }));
  const linked = [
    ['《神峰通考》卷二','红鸾天喜起例','红鸾（年支法）、天喜（红鸾对冲法）',
      'https://upload.wikimedia.org/wikipedia/commons/d/d1/NLC511-027032013020556-10361_神峯通考_第2卷.pdf#page=14',
      '原书起例以卯为子年红鸾起点，逆推至年支，天喜取红鸾对冲。此处存书影链接与起例摘要。'],
    ['《张果星宗》','禄勋与国印起位','国印（年干星宗参照）',
      'https://fortunetellerhk.com/verify/zhangguo-xingzong-01-194?engine=astrology',
      '星宗国印从禄位起第一，顺至第九位。此处仅存起位摘要，另有《神峰通考》提及张果国印的对照原文。'],
    ['《四柱预测讲义》','国印贵人日干表','国印贵人（日干今用法）',
      'https://files.yijingyixue.com/documents/BZP001_cd50f01b5c.pdf#page=46',
      '现代讲义列年干或日干起查。枢元将日干表与星宗年干起位分别展示。'],
    ['陆致极《八字命理动态分析教程》','日柱表 · 十灵日','十灵日（近现代通行表）',
      'https://www.vr-d.com/pdf-file/命理/八字命理动态分析教程-陆致极.pdf#page=294',
      '按近现代日柱表登记。此处仅保存来源和表项摘要；古籍初出处未核。'],
  ].map(([source,title,active,url,passage]) => ({
    source,title,active,url,passage,aliases:active,status:'查法已接入 · 外部来源',online:true,
  }));
  return [...indexed,...linked];
}

const noteTopics = [
  [/红鸾天印/, '按特定日干与时柱配对查格局线索。年支红鸾、红鸾对冲天喜使用另外的起例。', ['红鸾天印']],
  [/红鸾|红鸾对冲/, '这个条目按年支从卯逆起，天喜取红鸾所冲。与按四季或择日成日起的天喜分列。', ['红鸾天喜','天喜']],
  [/国印/, '星宗有按年干禄位数到第九的起法。近现代四柱也见按日干查支，条目名和命中依据会注明差异。', ['国印','唐符']],
  [/十灵/, '本条正在使用近现代的十个日柱对照。列入清单表示日柱命中表项，古籍首载尚待核。', ['十灵日']],
  [/孤鸾|九丑|八专/, '不同篇里有整列、单例及附带条件。此页注明实际采用的列案和柱位；同日命中多个名目可以并列。', ['孤鸾','九丑','八专','淫慾妨害煞']],
  [/天医|天喜（成日法）/, '这里按节令月取成日，正月起戌顺行。它属于择日资料。天喜的四季法、以及与红鸾配对的口径分别保留。', ['天医天喜','天神喜']],
  [/天乙/, '天乙是古籍贵神名。当前两支候选来自常用查表；卷三及《五行精纪》还分别讨论昼夜、干支配合、入庙，命中支位后仍有这些条件可复核。', ['天乙']],
  [/天官贵|阴官贵/, '《五行精纪》先列年干起查的支位歌诀，又列官遁等方法。此处把歌诀得到的支位单独标出来，方便对读。', ['阴官贵','天官贵']],
  [/文昌|福星|太极/, '旧籍的文昌贵、文星贵、福星贵、太极贵有交叉称呼。当前按各条标出的年干古歌或纳音位查，阅读时以所选原文和起查对象为准。', ['太极贵','文昌贵','福星贵']],
  [/咸池|桃花/, '咸池这里先按三合局查支位。《三命通会》该篇夹注还限制同类纳音；《渊海子平》另有滚浪桃花等复合条目。它们分开看。', ['咸池','桃花']],
  [/孤辰|寡宿/, '这一法从年支所属四方的边界进退一位。原篇另有隔角、互换、连属的判断；命中只说明本条位置对应。', ['孤辰寡宿','隔角']],
  [/劫煞|亡神/, '基准位由年支的三合组取得。古籍另按本命、纳音、同宫和克制关系列复合子目。这个命中仅用于定位相应查法。', ['劫煞','劫杀','亡神','天官符']],
  [/日刃/, '《渊海子平》此篇列三组日柱。此处按整柱查；若同时命中其他日干起查的刃类，应按各自的条件读。', ['日刃','阳刃']],
  [/红沙/, '这是按节令月支查日支的择日项目。古籍对条目的取舍还有讨论。与原局按年支取的暗金的煞分开。', ['暗金的煞','红沙','红煞']],
  [/羊刃|飞刃/, '原文从禄位讨论羊刃，另有阳干取法和阴干异说。当前排盘采用四个阳干已确认的试算对照；飞刃取其对冲。', ['羊刃','阳刃','飞刃']],
  [/学堂|词馆|天厨/, '学堂与词馆可按纳音取长生、临官，另有官贵、会禄等取法。天厨的干支全见条要同看食神透干与其禄位，不能把这几套条件互换。', ['学堂','词馆','食神','天厨']],
  [/空亡|禄入旬空/, '先分清由日柱推本日旬空、各柱自旬空和截路空亡。十恶大败的禄入旬空条用于核对本日自身的禄与旬空；年、月附加异说另看原书。', ['空亡','十恶大败']],
  [/月德|天德|天喜|天赦|月厌|月煞|旌|月空|干德|三公/, '这里保留月建、整柱和季节三种不同输入。天德卦位、择日天喜及年支红鸾天喜可出现同名项，须对照各自的起查说明。', ['天月德','天神喜']],
  [/元辰|绞煞|勾煞/, '本法使用年干阴阳和命主性别决定顺逆，再从年支进退。另有不分男女或另用“元辰”一词的传本，词义和起例要按原篇区分。', ['元辰','勾绞']],
  [/魁罡|金神|日德|日贵/, '这类条目先核指定日柱或时柱，命中可作为阅读入口。原篇的月令、昼夜、重叠、刑冲或会合条件还要逐项参看。', ['魁罡','金神','日德','日贵']],
];

export function annotateShenshaHit(hit, index) {
  const name = normalizeShenshaText(hit.name);
  const topic = noteTopics.find(([test]) => test.test(name));
  const hash = hit.url?.includes('#') ? decodeURIComponent(hit.url.split('#').at(-1)) : '';
  const terms = [name.split(/[（·]/,1)[0], ...(topic?.[2] ?? [])].filter(Boolean);
  const book = hit.source?.match(/《[^》]+》/)?.[0];
  const fromRuleBook = item => book && item.source.startsWith(book);
  const coreName = terms[0] ?? '';
  const original = index.find(item => fromRuleBook(item) && hash && item.title === hash)
    ?? index.find(item => fromRuleBook(item) && item.active.split('、').some(active => active && name.includes(normalizeShenshaText(active))))
    ?? index.find(item => fromRuleBook(item) && coreName && normalizeShenshaText(item.title).includes(coreName));
  const candidates = index.filter(item => item !== original && terms.some(term =>
    normalizeShenshaText(item.title + ' ' + item.aliases).includes(term)));
  const compared = [...(original ? [original] : []), ...candidates.slice(0,4)];
  return {
    note: topic?.[1] ?? '本条按所列起例定位命中。古籍中有些同名条目使用不同的年、月、日、时条件，引用时随条目保留口径。',
    hasRulePassage: Boolean(original && !original.online),
    passages: compared.map(item => ({
      title:item.title, source:item.source, url:item.url, passage:item.passage,
      kind:item.online ? '外部出处与核对摘要' : item === original ? '查法原文' : '对照文献',
    })),
  };
}
