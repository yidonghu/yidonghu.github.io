import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://yidonghu.github.io',
  build: {
    format: 'directory',
    // 样式内联进 HTML：避免旧页面缓存指向已被新部署删掉的 _astro/xxx.css，
    // 出现整页无样式的裸 HTML（GitHub Pages 无法给哈希资源设长缓存）
    inlineStylesheets: 'always',
  },
  markdown: {
    shikiConfig: {
      theme: 'github-dark-dimmed',
      wrap: true,
    },
  },
});
