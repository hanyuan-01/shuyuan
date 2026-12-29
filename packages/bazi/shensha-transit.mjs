import { previewShensha } from './shensha-trial.mjs';
import { fourVoidElement, naYinElement } from './shensha-classical.mjs';
import { pillarPosition } from './sexagenary.mjs';

const branches = '子丑寅卯辰巳午未申酉戌亥';
const partners = '丑子亥戌酉申未午巳辰卯寅';
const horseChapter = '《三命通会》卷三〈论驿马〉';
const horseUrl = 'https://zh.wikisource.org/w/index.php?oldid=657369#論驛馬';
const voidUrl = 'https://zh.wikisource.org/w/index.php?oldid=657369#論空亡';

const calendarRefs = 'https://zh.wikisource.org/w/index.php?oldid=657369#論天月徳';
const redSandUrl = 'https://zh.wikisource.org/w/index.php?oldid=627179#紅沙';
const dayNames = new Set(['天赦日','四废日（正文）','四废日（三历会同补列）','天地转日',
  '月德贵人','月德合','月空','天德（干位日见）','天德合（历例干位）',
  '天德四维（日支邻支说）','天德四维（日支墓位说）']);
const isPair = value => typeof value === 'string' && value.length === 2 && pillarPosition(value[0],value[1]) !== null;
const toPillar = value => ({stem:value[0],branch:value[1]});

function calendarReference(kind, pair, month, effectiveDay) {
  const label = {month:'流月',day:'流日',hour:'流时'}[kind];
  if (kind === 'hour') {
    if (!isPair(effectiveDay)) return [];
    return previewShensha({year:{branch:'子'},day:toPillar(effectiveDay),hour:toPillar(pair)})
      .filter(hit => hit.position === 'hour' && hit.name === '截路空亡')
      .map(hit => ({
        ...hit, position:label, period:pair, basis:'flowDayStem', variant:'所选时段的实际流日干',
        description:hit.description + ' 本次以流时所属的实际流日干起查。',
      }));
  }
  const flowMonth = kind === 'month' ? pair : month;
  if (!isPair(flowMonth)) return [];
  const monthBranch = flowMonth[1];
  const target = ['巳','丑','酉'][branches.indexOf(monthBranch)%3];
  const results = [];
  if (kind === 'month') {
    const monthDe = ['壬','庚','丙','甲'][['申子辰','巳酉丑','寅午戌','亥卯未'].findIndex(group => group.includes(monthBranch))];
    results.push({
      name:'月德日干索引', position:label, period:pair, basis:'flowMonth', basisBranch:monthBranch,
      targetField:'stem', targetBranch:monthDe, variant:'起查参考，待选流日核对',
      source:'《三命通会》卷三〈论天月德〉',url:calendarRefs,
      description:'由所选节令月支预列月德对应日干。选定流日后再核命中。',
    });
  } else {
    results.push(...previewShensha({year:{branch:'子'},month:toPillar(flowMonth),day:toPillar(pair)})
      .filter(hit => hit.position === 'day' && dayNames.has(hit.name))
      .map(hit => ({
        ...hit, position:label, period:pair, basis:'flowMonth', basisBranch:monthBranch,
        variant:hit.variant ? '流日对照 · '+hit.variant : '按所选节令月与流日核对',
      })));
  }
  const monthIndex = branches.indexOf(monthBranch);
  const chengDay = branches[(monthIndex+8)%12];
  if (kind === 'month' || pair[1] === chengDay) {
    for (const name of ['天医','天喜（成日法）']) results.push({
      name:kind === 'month' ? name+'·日支索引' : name+'·择日',
      position:label, period:pair, basis:'flowMonth', basisBranch:monthBranch,
      targetField:'branch',targetBranch:chengDay, variant:kind === 'month' ? '起查参考，待选流日核对' : '《协纪辨方书》成日法',
      source:'《钦定协纪辨方书》卷四〈天医天喜〉',
      url:'https://zh.wikisource.org/w/index.php?oldid=787340',
      description:'从节令月支顺推八位，取十二建除的成日。天喜另有按四季或红鸾对冲的口径，当前条目标为成日法。',
    });
  }
  const alternate = ['酉','丑','巳'][monthIndex%3];
  const redSandVariants = [['转神历引法',target], ...(alternate === target ? [] : [['别本引法',alternate]])];
  for (const [variant, dayBranch] of redSandVariants) {
    if (kind !== 'month' && pair[1] !== dayBranch) continue;
    results.push({
      name:'红沙·' + variant, position:label, period:pair, basis:'flowMonth', basisBranch:monthBranch,
      targetField:'branch',targetBranch:dayBranch,
      variant:(kind === 'month' ? '起查参考 · ' : '择日异说 · ') + variant,
      source:'《钦定协纪辨方书》卷三十六〈红沙〉',url:redSandUrl,
      description:'按节令月分孟、仲、季。转神历引法取酉、巳、丑；别本取巳、酉、丑。《协纪辨方书》将此列入辨讹；这里只供对读，原局暗金的煞另列。',
    });
  }
  return results;
}

export function previewTransitShensha(pillars, periods, sex) {
  if (!Array.isArray(periods)) return [];
  const emptyElement = fourVoidElement(pillars?.year);
  return periods.flatMap(({kind, pair, month, effectiveDay}) => {
    if (!isPair(pair)) return [];
    if (['month','day','hour'].includes(kind)) return calendarReference(kind,pair,month,effectiveDay);
    if (!['luck','year'].includes(kind) || pillarPosition(pillars?.year?.stem,pillars?.year?.branch) === null) return [];
    const position = kind === 'luck' ? '大运' : '流年';
    const marker = {stem:pair[0],branch:pair[1]};
    const probe = previewShensha({...pillars, transit:marker},sex);
    const results = probe.filter(hit => hit.position === 'transit' && ['驿马','元辰'].includes(hit.name))
      .map(hit => ({
        ...hit, position, period:pair,
        description:hit.description + ' 此处沿用原局起查点，只用所选岁运柱做对照。',
      }));
    if (kind === 'year') {
      const mate = partners[branches.indexOf(marker.branch)];
      if (previewShensha({...pillars, transit:{branch:mate}},sex).some(hit => hit.position === 'transit' && hit.name === '驿马')) {
        results.push({name:'流年合驿马',position,period:pair,basis:'year',basisBranch:pillars.year.branch,
          targetField:'branch',targetBranch:marker.branch,source:horseChapter,url:horseUrl,
          description:'由原局年支查驿马，所选太岁地支与驿马支六合。原篇举甲子生人寅为马，太岁至亥为例。'});
      }
    }
    if (kind === 'luck' && emptyElement && naYinElement(marker) === emptyElement) {
      results.push({name:'四大空亡（大运纳音）',position,period:pair,basis:'yearPillar',
        basisBranch:pillars.year.stem+pillars.year.branch,targetField:'pillar',targetBranch:pair,
        source:'《三命通会》卷三〈论空亡〉四大空亡条',url:voidUrl,
        description:'按生年所属旬定缺项。所选大运纳音为' + emptyElement + '，命中该旬空项。'});
    }
    return results;
  });
}
