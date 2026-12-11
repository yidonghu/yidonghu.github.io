/**
 * 游戏区的数据源：src/data/games/*.md
 * 与 content.ts 同样的思路，只是单独一个文件夹，互不干扰。
 */

type MdModule = {
  frontmatter?: Record<string, any>;
  default?: any;
};

export type Game = {
  slug: string;
  data: Record<string, any>;
  Content: any;
};

const gameModules = import.meta.glob('../data/games/*.md', { eager: true }) as Record<string, MdModule>;

function slugOf(filePath: string): string {
  return filePath.split('/').pop()!.replace(/\.md$/, '');
}

/** 按 order 升序（缺省 999），同序按 slug 排 */
export function getAllGames(): Game[] {
  return Object.entries(gameModules)
    .map(([path, mod]) => ({
      slug: slugOf(path),
      data: mod.frontmatter ?? {},
      Content: mod.default,
    }))
    .sort((a, b) => Number(a.data.order ?? 999) - Number(b.data.order ?? 999) || a.slug.localeCompare(b.slug));
}

export function getPlayableGames(): Game[] {
  return getAllGames().filter((g) => typeof g.data.playable === 'string' && g.data.playable);
}