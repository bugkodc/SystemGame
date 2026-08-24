// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';
import { LikeC4VitePlugin } from 'likec4/vite-plugin';
import starlightVersions from 'starlight-versions';
import rehypeBaseLinks from './src/rehype-base-links.mjs';
import remarkSourceLinks from './src/remark-source-links.mjs';

const site = process.env.SITE_URL || 'http://localhost:4321';
const rawBase = process.env.BASE_PATH || '/';
const base = rawBase === '/' ? '/' : `/${rawBase.replace(/^\/+|\/+$/g, '')}`;

// Blob root of the repository holding the Unreal source, e.g.
// `https://github.com/bugkodc/StudentRush/blob/main`. Unset means the source is
// not published, and `../../Source/...` links render as inline code instead.
const sourceBaseUrl = process.env.SOURCE_BASE_URL || '';

// Reading order is authored by hand, not derived from the filesystem: adding a
// page must not silently reshuffle the order a reader is guided through.
const sidebar = [
  {
    label: 'Bắt đầu ở đây',
    items: [
      { label: 'Tổng quan', slug: 'index' },
      { label: 'Game này là gì', slug: 'game-la-gi' },
      { label: 'Từ điển thuật ngữ', slug: 'glossary' },
      { label: 'Kiến trúc C4', slug: 'architecture' },
    ],
  },
  {
    label: 'Hệ thống',
    items: [
      { label: '1 · Bản đồ hệ thống', slug: 'systems/architecture' },
      { label: '2 · Bản đồ & Lưới', slug: 'systems/grid-map' },
      { label: '3 · Chướng ngại vật', slug: 'systems/obstacle' },
      { label: '4 · Điều khiển & Input', slug: 'systems/input' },
      { label: '5 · Di chuyển & Netcode', slug: 'systems/movement-net' },
      { label: '6 · Mạng chuyên sâu', slug: 'systems/network' },
      { label: '7 · Vòng đời trận đấu', slug: 'systems/match-flow' },
      { label: '8 · Tường biên', slug: 'systems/border' },
      { label: '9 · Theme & Skin', slug: 'systems/theme-decorator' },
      { label: '10 · Lưu trữ dữ liệu', slug: 'systems/save-data' },
    ],
  },
  {
    label: 'Hướng dẫn',
    items: [
      { label: 'Onboarding', slug: 'guides/onboarding' },
      { label: 'Unreal primer', slug: 'guides/unreal-primer' },
      { label: 'Theo dấu một nước đi', slug: 'guides/walkthrough-mot-nuoc-di' },
      { label: 'Chỉnh gameplay', slug: 'guides/tuning-gameplay' },
      { label: 'Thêm nội dung mới', slug: 'guides/add-new-content' },
      { label: 'Debugging', slug: 'guides/debugging' },
    ],
  },
  {
    label: 'Tra cứu',
    items: [
      { label: 'Settings', slug: 'reference/settings' },
      { label: 'DataTable & Data Asset', slug: 'reference/data-tables' },
    ],
  },
  {
    label: 'Quyết định kiến trúc (ADR)',
    items: [
      { label: 'ADR-0001 · Seat', slug: 'decisions/0001-seat-la-obstacle-id-va-offset' },
      { label: 'ADR-0002 · DestSeat', slug: 'decisions/0002-client-chot-destseat' },
      { label: 'ADR-0003 · NetState', slug: 'decisions/0003-netstate-serialize-nguyen-khoi' },
      { label: 'ADR-0004 · Obstacle là hàm', slug: 'decisions/0004-obstacle-la-ham-thuan-cua-thoi-gian' },
      { label: 'ADR-0005 · Chunk seed', slug: 'decisions/0005-replicate-chunk-seed-thay-vi-o-luoi' },
      { label: 'ADR-0006 · Công tắc mạng', slug: 'decisions/0006-ba-co-che-mang-la-cong-tac-bat-tat-duoc' },
    ],
  },
];

export default defineConfig({
  site,
  base,
  output: 'static',
  markdown: {
    remarkPlugins: [[remarkSourceLinks, { baseUrl: sourceBaseUrl }]],
    rehypePlugins: [[rehypeBaseLinks, { base }]],
  },
  integrations: [
    // Must run before mdx() so ```mermaid fences are transformed before MDX
    // takes over the pipeline.
    mermaid({ autoTheme: true }),
    react(),
    starlight({
      title: 'StudentRush Docs',
      description:
        'Tài liệu kiến trúc và gameplay của StudentRush — game nhảy lưới nhiều người chơi trên Unreal Engine 5.',
      defaultLocale: 'root',
      locales: { root: { label: 'Tiếng Việt', lang: 'vi' } },
      sidebar,
      customCss: ['./src/styles/layout.css', './src/styles/mermaid.css'],
      head: [
        {
          tag: 'script',
          attrs: { src: `${base === '/' ? '' : base}/mermaid-zoom.js`, defer: true },
        },
      ],
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/bugkodc/SystemGame' },
      ],
      plugins: [
        starlightVersions({
          // "Latest" là bản đang sống, sửa hằng ngày.
          // Mỗi mục trong `versions` là một ảnh chụp ĐÓNG BĂNG: nội dung của nó
          // nằm trong `src/content/docs/<slug>/` và không bao giờ được sửa nữa.
          // Muốn chốt bản kế tiếp thì thêm `{ slug: 'v2' }` rồi chạy `npm run dev`
          // một lần — plugin tự copy nội dung Latest hiện tại sang `v2/`.
          current: { label: 'Latest' },
          versions: [{ slug: 'v1' }],
        }),
      ],
    }),
    mdx(),
  ],
  vite: {
    plugins: [
      LikeC4VitePlugin({
        workspace: './likec4',
        throwIfInvalid: true,
      }),
    ],
  },
});
