import { readFileSync } from 'node:fs';

const catalog = JSON.parse(readFileSync(new URL('../../knowledge/classics/catalog.json', import.meta.url), 'utf8'));
const byId = new Map(catalog.sources.map(source => [source.id, source]));

export function classicsLibrary() {
  return {
    version: catalog.version,
    schools: catalog.schools,
    categories: catalog.categories,
    sources: catalog.sources,
    entries: catalog.entries.map(entry => ({ ...entry, source: byId.get(entry.sourceId) })),
  };
}

/**
 * 按书名查作者与版本。
 *
 * 报告第 12 节原先只登记「书、篇、原句」三级，缺作者与版本，
 * 而项目要求「每本书保留书名、作者或注家、版本」。此处直接取 catalog 的登记，
 * 不在报告里另抄一份——抄一份就有两份会各自走样。
 * 一书可能有多条登记（正文、评注、不同版本），故返回全部，不擅自挑一条。
 */
export function editionsOf(book) {
  return catalog.sources
    .filter(source => source.book === book)
    .map(source => ({
      id: source.id,
      author: source.author ?? null,
      edition: source.edition ?? null,
      layer: source.layer ?? null,
      url: source.url ?? null,
    }));
}

/**
 * 查一书在 catalog 里的登记；查不到时返回 undefined 而非空数组，
 * 使调用方能区分「此书无版本登记」与「书名对不上」。
 *
 * 项目里已有实例：报告引「滴天髓」，catalog 登记的是「滴天髓·原文」，
 * 名字差三字就静默查不到，报告里那一行作者版本凭空消失。
 * 故此处另给一张书名别名表，只登记确实指同一部书的异名，不猜。
 */
const BOOK_ALIASES = Object.freeze({
  滴天髓: ['滴天髓', '滴天髓·原文'],
  子平真诠: ['子平真诠', '子平真诠评注'],
});

export function editionsOfBook(book) {
  const names = BOOK_ALIASES[book] ?? [book];
  const found = catalog.sources.filter(source => names.includes(source.book));
  if (found.length === 0) return { book, found: false, editions: [] };
  return {
    book,
    found: true,
    editions: found.map(source => ({
      id: source.id,
      registeredAs: source.book,
      author: source.author ?? null,
      edition: source.edition ?? null,
      layer: source.layer ?? null,
      url: source.url ?? null,
    })),
  };
}

// Source pages are local archival snapshots; they are not rules approved for synthesis.
const archiveRoot = new URL('../../knowledge/classics/sources/', import.meta.url);
export function classicsArchive(sourceId) {
  const index = JSON.parse(readFileSync(new URL('manifest.json', archiveRoot), 'utf8'));
  return index.pages.filter(page => page.sourceId === sourceId && page.status === 'archived'
    && /^[a-z0-9-]+\.txt$/.test(page.file));
}

export function readClassicsPage(sourceId, file) {
  const page = classicsArchive(sourceId).find(candidate => candidate.file === file);
  if (!page) throw new Error('未找到已归档的原文。');
  return readFileSync(new URL(page.file, archiveRoot), 'utf8');
}
