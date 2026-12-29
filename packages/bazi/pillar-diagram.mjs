import { listNatalRelations } from './relations-trial.mjs';

const pillars = [
  ['year', '年柱', '祖辈'],
  ['month', '月柱', '父母'],
  ['day', '日柱', '配偶'],
  ['hour', '时柱', '子女'],
];
const elements = '木火土金水';
const elementGroups = ['甲乙寅卯', '丙丁巳午', '戊己辰戌丑未', '庚辛申酉', '壬癸亥子'];
const sexSpecificSource = '《三命通会》卷七〈论六亲〉';
const zipingSource = '《子平真诠》〈论宫分用神配六亲〉';
const zipingUrl = 'https://www.donglishuzhai.net/chapter/3736.html';
const sanmingUrl = 'https://zh.wikisource.org/w/index.php?oldid=2082208';

function flowBetween(columns) {
  const links = [];
  for (const field of ['stem', 'branch']) {
    for (const from of columns) {
      const first = elements.indexOf(from[field]?.element ?? '');
      for (const to of columns) {
        if (from === to || !from[field] || !to[field]) continue;
        const second = elements.indexOf(to[field].element);
        const difference = (second - first + 5) % 5;
        if (difference === 1 || difference === 2) {
          links.push({
            field, from: from.index, to: to.index, type: difference === 1 ? '生' : '克',
            fromChar: from[field].character, toChar: to[field].character,
            fromElement: from[field].element, toElement: to[field].element,
          });
        }
      }
    }
  }
  return links;
}

function role(name, palace, gods, source = zipingSource, url = zipingUrl) {
  return { name, palace, gods, source, url };
}

export function buildPillarDiagram(chartPillars, details, sex) {
  const columns = pillars.map(([key, label, palace], index) => {
    const value = chartPillars[key];
    const detail = details?.[key];
    const node = character => character
      ? { character, element: elements[elementGroups.findIndex(group => group.includes(character))] }
      : null;
    return {
      key, index, label, palace,
      alternatePalace: key === 'month' ? {
        label: '兄弟同辈',
        scope: '该段以男命为例，月柱参看兄弟，同段以年参父、胎参母。',
        source: sexSpecificSource, url: sanmingUrl,
      } : null,
      stem: node(value?.stem), branch: node(value?.branch),
      stemGod: key === 'day' ? null : detail?.tenGod,
      hidden: (detail?.hiddenStems ?? []).map((stem, i) => ({ stem, god: detail?.hiddenTenGods?.[i] })),
    };
  });
  const relations = listNatalRelations(chartPillars).map(relation => ({
    ...relation,
    field: relation.field ?? 'branch',
    positions: relation.columns.split(/ × |、/).map(label => columns.findIndex(col => col.label === label)),
  }));
  const roles = [
    role('祖辈', 'year', []),
    role('父亲', 'month', ['偏财']),
    role('母亲', 'month', ['正印']),
    role('兄弟姐妹', null, ['比肩','劫财'], sexSpecificSource, sanmingUrl),
    role('配偶', 'day', sex === 'male' ? ['正财'] : sex === 'female' ? ['正官'] : [],
      sex === 'female' ? sexSpecificSource : zipingSource, sex === 'female' ? sanmingUrl : zipingUrl),
    role('子女', 'hour', sex === 'male' ? ['正官','七杀'] : sex === 'female' ? ['食神','伤官'] : [],
      sex === 'female' ? sexSpecificSource : zipingSource, sex === 'female' ? sanmingUrl : zipingUrl),
  ].map(rule => ({
    ...rule,
    matches: columns.flatMap(col => [
      ...(rule.gods.includes(col.stemGod)
        ? [{ column: col.index, field: 'stem', character: col.stem?.character, god: col.stemGod }] : []),
      ...col.hidden.filter(({ god }) => rule.gods.includes(god)).map(({ stem, god }) =>
        ({ column: col.index, field: 'hidden', character: stem, god })),
    ]),
  }));
  return { columns, links: flowBetween(columns), relations, roles, palaceSource: zipingSource, palaceUrl: zipingUrl };
}
