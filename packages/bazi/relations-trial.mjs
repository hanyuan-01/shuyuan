const stemPairs = new Map([
  ['甲己','土'], ['乙庚','金'], ['丙辛','水'], ['丁壬','木'], ['戊癸','火'],
].map(([pair, element]) => [[...pair].sort().join(''), element]));
const elementGroups = ['甲乙寅卯','丙丁巳午','戊己辰戌丑未','庚辛申酉','壬癸亥子'];
const stemSource = '《三命通会》卷二〈论十干合〉〈论十干化气〉';
const stemUrl = 'https://zh.wikisource.org/wiki/三命通會_(四庫全書本)/卷02#論十干合';
const timingSource = '《滴天髓阐微》〈岁运〉';
const timingUrl = 'https://ctext.org/wiki.pl?chapter=826601&if=en';
function overcomes(a, b) {
  if (!a || !b) return false;
  const left = elementGroups.findIndex(group => group.includes(a));
  const right = elementGroups.findIndex(group => group.includes(b));
  return left >= 0 && right >= 0 && (right-left+5)%5 === 2;
}
const branchGroups = [
  ['六合', '子丑 寅亥 卯戌 辰酉 巳申 午未'],
  ['六冲', '子午 丑未 寅申 卯酉 辰戌 巳亥'],
  ['六害', '子未 丑午 寅巳 卯辰 申亥 酉戌'],
  ['相破', '子酉 丑辰 寅亥 卯午 巳申 未戌'],
  ['相刑', '子卯 寅巳 巳申 申寅 丑戌 戌未 未丑 辰辰 午午 酉酉 亥亥'],
].map(([name, pairs]) => [name, new Set(pairs.split(' ').map(pair => [...pair].sort().join('')))]);
const fullGroups = [
  {
    type: '三合',
    groups: [['申子辰','水'], ['寅午戌','火'], ['亥卯未','木'], ['巳酉丑','金']],
    source: '《三命通会》卷二〈论支元三合〉',
    url: 'https://skqs.dazhishi.com/show_bzyaknznyg.html',
  },
  {
    type: '三会',
    groups: [['寅卯辰','木','东方'], ['巳午未','火','南方'], ['申酉戌','金','西方'], ['亥子丑','水','北方']],
    source: '《滴天髓阐微》〈方局〉',
    url: 'https://upload.wikimedia.org/wikipedia/commons/d/db/SSID-11335994_%E6%BB%B4%E5%A4%A9%E9%AB%93%E9%97%A1%E5%BE%AE.pdf#page=138',
  },
];
const columnLabels = { year: '年柱', month: '月柱', day: '日柱', hour: '时柱' };
const pairKey = (a, b) => [a, b].sort().join('');

export function listNatalRelations(pillars) {
  const entries = Object.keys(columnLabels).map(position => [position, pillars[position]]).filter(([, pillar]) => pillar);
  const relations = [];
  for (let index = 0; index < entries.length; index++) {
    const [leftPosition, left] = entries[index];
    for (const [rightPosition, right] of entries.slice(index + 1)) {
      const columns = columnLabels[leftPosition] + ' × ' + columnLabels[rightPosition];
      const stemMatch = stemPairs.get(pairKey(left.stem, right.stem));
      if (stemMatch) relations.push({
        type:'天干五合', field:'stem', columns, characters:left.stem+right.stem,
        label:'五合趋' + stemMatch, element:stemMatch, status:'两干齐见',
        source:stemSource, url:stemUrl, note:'所标五行为传统合化方向，是否化气须另查月令与全局。',
      });
      const stemConflict = overcomes(left.stem,right.stem) || overcomes(right.stem,left.stem);
      if (stemConflict) {
        const from = overcomes(left.stem,right.stem) ? left : right;
        const to = from === left ? right : left;
        relations.push({type:'天干相克',field:'stem',columns,characters:left.stem+right.stem,
          label:from.stem+'克'+to.stem, source:stemSource, url:stemUrl,
          note:'按天干所属五行标明相克方向，作用强弱另核。'});
        if (branchGroups[1][1].has(pairKey(left.branch,right.branch))) {
          relations.push({type:'天克地冲',field:'branch',columns,characters:left.branch+right.branch,
            label:'天克地冲',source:timingSource,url:timingUrl,
            note:from.stem+'克'+to.stem+'，同时 '+left.branch+right.branch+'六冲。这里只标同一对柱的组合。'});
        }
      }
      for (const [name, pairs] of branchGroups) {
        if (pairs.has(pairKey(left.branch, right.branch))) {
          relations.push({ type: name, columns, characters: left.branch + right.branch });
        }
      }
    }
  }
  for (const [pair] of stemPairs) {
    const [a,b] = pair;
    const aCount = entries.filter(([, pillar]) => pillar.stem === a).length;
    const bCount = entries.filter(([, pillar]) => pillar.stem === b).length;
    if (!(aCount && bCount && (aCount+bCount >= 3))) continue;
    const matched = entries.filter(([, pillar]) => pillar.stem === a || pillar.stem === b);
    relations.push({
      type:'争合妒合候选',field:'stem',columns:matched.map(([position]) => columnLabels[position]).join('、'),
      characters:matched.map(([, pillar]) => pillar.stem).join(''),label:'争合／妒合候选',
      source:'《子平真诠》〈论十干合而不合〉',
      url:'https://changxianyi.com/guji/ziping/wz-20260914/chapter-006/',
      note:'按多干共见同类五合对象标候选。干序、间隔和阻隔条件另看；此处不将一概判成争妒。',
    });
  }
  for (const [position, pillar] of entries) {
    const up = overcomes(pillar.stem,pillar.branch);
    if (!up && !overcomes(pillar.branch,pillar.stem)) continue;
    const label = up ? '干克支（盖头参考）' : '支克干（截脚参考）';
    relations.push({
      type:up ? '干克支' : '支克干', field:'branch', columns:columnLabels[position],
      characters:pillar.stem+pillar.branch, label, source:timingSource, url:timingUrl,
      note:'此处仅标同柱表层五行生克；任注原文主要在岁运喜忌下讨论盖头与截脚。',
    });
  }
  for (const { type, groups, source, url } of fullGroups) {
    for (const [characters, element, direction] of groups) {
      if ([...characters].every(branch => entries.some(([, pillar]) => pillar.branch === branch))) {
        const columns = entries.filter(([, pillar]) => characters.includes(pillar.branch))
          .map(([position]) => columnLabels[position]).join('、');
        const label = type + (direction ? direction + element : element + '局');
        relations.push({
          type, columns, characters, element, label, status: '三支齐见',
          source, url,
        });
      } else if (type === '三合') {
        const matched = [...characters].filter(branch => entries.some(([, pillar]) => pillar.branch === branch));
        if (matched.length !== 2) continue;
        const missing = [...characters].find(branch => !matched.includes(branch));
        const columns = entries.filter(([, pillar]) => matched.includes(pillar.branch))
          .map(([position]) => columnLabels[position]).join('、');
        relations.push({
          type:'三合缺支',columns,characters:matched.join(''),element, source, url,
          label:(missing === characters[1] ? '拱合参考' : '半合参考') + ' · 缺' + missing,
          status:'三支未齐',note:'参照三合生、旺、墓的组合定位缺字；不按完整三合局或合化算。',
        });
      }
    }
  }
  return relations;
}
