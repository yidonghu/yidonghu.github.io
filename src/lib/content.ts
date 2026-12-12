import { getAllGames } from './games';

type MdModule = {
  frontmatter?: Record<string, any>;
  default?: any;
  rawContent?: string | Uint8Array | (() => string);
  getHeadings?: () => Array<{ depth: number; slug: string; text: string }>;
};

export type Post = {
  slug: string;
  data: Record<string, any>;
  Content: any;
  body: string;
  headings: Array<{ depth: number; slug: string; text: string }>;
  readingTime: number;
};

export type Resource = {
  slug: string;
  data: Record<string, any>;
  Content: any;
  body: string;
};

/** 根路径下的自定义页面：/xxxx/ */
export type CustomPage = {
  slug: string;
  data: Record<string, any>;
  Content: any;
  body: string;
};

const postModules = import.meta.glob('../data/posts/*.md', { eager: true }) as Record<string, MdModule>;
const resourceModules = import.meta.glob('../data/resources/*.md', { eager: true }) as Record<string, MdModule>;
const pageModules = import.meta.glob('../data/pages/*.md', { eager: true }) as Record<string, MdModule>;

/** 与静态路由重名的页面会被忽略，避免抢路径 */
const RESERVED_SLUGS = new Set(['posts', 'resources', 'tags', 'archive', 'about', 'rss', '404', 'index']);

/** 不同版本的 Markdown 模块对 rawContent 的暴露方式不一致，这里统一成字符串 */
function rawOf(mod: MdModule): string {
  const rc = mod.rawContent as any;
  if (typeof rc === 'string') return rc;
  if (typeof rc === 'function') {
    try {
      const v = rc();
      return typeof v === 'string' ? v : '';
    } catch {
      return '';
    }
  }
  if (rc instanceof Uint8Array) return new TextDecoder().decode(rc);
  return '';
}

function slugOf(filePath: string): string {
  return filePath.split('/').pop()!.replace(/\.md$/, '');
}

/** Markdown 标题在无法调用 getHeadings 时的兜底解析 */
function headingsFromBody(body: string) {
  const out: Array<{ depth: number; slug: string; text: string }> = [];
  const lines = body.split('\n');
  let inFence = false;
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    if (inFence) continue;
    const m = line.match(/^(#{2,3})\s+(.+?)\s*#*\s*$/);
    if (!m) continue;
    const text = m[2].trim();
    const slug = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .trim()
      .replace(/\s+/g, '-');
    out.push({ depth: m[1].length, slug, text });
  }
  return out;
}

function readingTimeOf(body: string): number {
  const cjk = (body.match(/[\u4e00-\u9fa5]/g) || []).length;
  const words = body.replace(/[\u4e00-\u9fa5]/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(cjk / 400 + words / 200));
}

export function getAllPosts(): Post[] {
  return Object.entries(postModules)
    .map(([path, mod]) => {
      const data = mod.frontmatter ?? {};
      const body = rawOf(mod);
      let headings: Array<{ depth: number; slug: string; text: string }> = [];
      try {
        headings = typeof mod.getHeadings === 'function' ? mod.getHeadings() : [];
      } catch {
        headings = [];
      }
      if (!headings.length) headings = headingsFromBody(body);
      return {
        slug: slugOf(path),
        data,
        Content: mod.default,
        body,
        headings,
        readingTime: readingTimeOf(body),
      };
    })
    .filter((p) => !p.data.draft)
    .sort((a, b) => new Date(b.data.pubDate).getTime() - new Date(a.data.pubDate).getTime());
}

export function getPostSlugs(): string[] {
  return getAllPosts().map((p) => p.slug);
}

export function getAllResources(): Resource[] {
  return Object.entries(resourceModules)
    .map(([path, mod]) => ({
      slug: slugOf(path),
      data: mod.frontmatter ?? {},
      Content: mod.default,
      body: rawOf(mod),
    }))
    .sort((a, b) => new Date(b.data.updated ?? 0).getTime() - new Date(a.data.updated ?? 0).getTime());
}

/** 根路径自定义页面，按 order 升序 */
export function getAllPages(): CustomPage[] {
  return Object.entries(pageModules)
    .map(([path, mod]) => ({
      slug: slugOf(path),
      data: mod.frontmatter ?? {},
      Content: mod.default,
      body: rawOf(mod),
    }))
    .filter((p) => !p.data.draft && !RESERVED_SLUGS.has(p.slug))
    .sort((a, b) => Number(a.data.order ?? 999) - Number(b.data.order ?? 999) || a.slug.localeCompare(b.slug));
}

export function allTags(posts: Post[] = getAllPosts()): Array<{ tag: string; count: number }> {  const map = new Map<string, number>();
  for (const p of posts) {
    const tags: string[] = Array.isArray(p.data.tags) ? p.data.tags : [];
    for (const t of tags) map.set(t, (map.get(t) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function formatDate(value: string | Date): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}.${m}.${day}`;
}

/* ---------- 统一标签系统：文章 / 资源 / 自定义页面 / 游戏 共用 ---------- */

export type TagEntry = {
  kind: 'post' | 'resource' | 'page' | 'game';
  kindLabel: string;
  slug: string;
  title: string;
  href: string;
  date: string;
  tags: string[];
};

function tagsOf(data: Record<string, any>): string[] {
  return Array.isArray(data.tags) ? data.tags.filter((t) => typeof t === 'string' && t.trim()) : [];
}

/** 所有带 tags 的内容，统一成一种结构，供标签墙和标签页使用 */
export function getAllTagged(): TagEntry[] {
  const out: TagEntry[] = [];

  for (const p of getAllPosts()) {
    out.push({
      kind: 'post',
      kindLabel: '文章',
      slug: p.slug,
      title: p.data.title ?? p.slug,
      href: `/posts/${p.slug}/`,
      date: String(p.data.pubDate ?? ''),
      tags: tagsOf(p.data),
    });
  }

  for (const r of getAllResources()) {
    out.push({
      kind: 'resource',
      kindLabel: '资源',
      slug: r.slug,
      title: r.data.title ?? r.slug,
      href: `/resources/${r.slug}/`,
      date: String(r.data.updated ?? ''),
      tags: tagsOf(r.data),
    });
  }

  for (const g of getAllPages()) {
    out.push({
      kind: 'page',
      kindLabel: '页面',
      slug: g.slug,
      title: g.data.title ?? g.slug,
      href: `/${g.slug}/`,
      date: String(g.data.updated ?? ''),
      tags: tagsOf(g.data),
    });
  }

  for (const g of getAllGames()) {
    out.push({
      kind: 'game',
      kindLabel: '游戏',
      slug: g.slug,
      title: g.data.title ?? g.slug,
      href: `/game/${g.slug}/`,
      date: String(g.data.updated ?? ''),
      tags: tagsOf(g.data),
    });
  }

  return out.filter((e) => e.tags.length > 0);
}

/** 标签统计：跨四类内容合并计数 */
export function countAllTags(entries: TagEntry[] = getAllTagged()): Array<{ tag: string; count: number }> {
  const map = new Map<string, number>();
  for (const e of entries) {
    for (const t of e.tags) map.set(t, (map.get(t) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/** 某个标签下的所有条目（文章在前，其余按日期倒序） */
export function getTagEntries(tag: string): TagEntry[] {
  const order: Record<TagEntry['kind'], number> = { post: 0, resource: 1, page: 2, game: 3 };
  return getAllTagged()
    .filter((e) => e.tags.includes(tag))
    .sort((a, b) => order[a.kind] - order[b.kind] || (a.date < b.date ? 1 : -1));
}
