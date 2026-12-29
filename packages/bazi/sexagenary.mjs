const stems = [...'甲乙丙丁戊己庚辛壬癸'];
const branches = [...'子丑寅卯辰巳午未申酉戌亥'];
const cycle = Object.freeze(Array.from({ length: 60 }, (_, index) => Object.freeze({
  stem: stems[index % stems.length],
  branch: branches[index % branches.length],
})));
const indices = new Map(cycle.map(({ stem, branch }, index) => [stem + branch, index]));

export function pillarAt(position) {
  if (!Number.isSafeInteger(position)) throw new TypeError('Expected an integer cycle position');
  return cycle[((position % cycle.length) + cycle.length) % cycle.length];
}

export function pillarPosition(stem, branch) {
  if (typeof stem !== 'string' || typeof branch !== 'string' || stem.length !== 1 || branch.length !== 1) {
    return null;
  }
  return indices.get(stem + branch) ?? null;
}
