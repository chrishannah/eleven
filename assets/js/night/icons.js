export const spark = `<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" shape-rendering="crispEdges" fill="currentColor"><path d="M8 3h2v5h2v2h5v2h-5v2h-2v5H8v-5H6v-2H1v-2h5V8h2zm10-3h1v3h3v1h-3v3h-1V4h-3V3h3zm1 15h2v2h2v2h-2v2h-2v-2h-2v-2h2z"/></svg>`;
const paths = {
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  rss: '<path d="M4 4a16 16 0 0 1 16 16M4 10a10 10 0 0 1 10 10"/><circle cx="5.5" cy="18.5" r="1.6" fill="currentColor"/>',
  arrow: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
  back: '<path d="M21 12H3m7-7-7 7 7 7"/>',
  external: '<path d="M5 19 19 5M6 5h13v13"/>',
  down: '<path d="M12 3v18m-7-7 7 7 7-7"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  menu: '<path d="M3 7h18M3 16h18"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  camera:
    '<path d="M4 6h3l1.5-2.5h7L17 6h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/>',
  folder: '<path d="M2 6a2 2 0 0 1 2-2h5l2.5 3H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z"/>',
  post: '<path d="M14 2H5v20h14V7Zm0 0v6h5m-10 5h6m-6 4h4"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7m2.2 5.8a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  feather: '<path d="M3 21 15 9M8 16V9l5.5-5.5a5 5 0 0 1 7 7L18 13h-4l1.5 2-2.5 2H7"/>',
  grid: '<path d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z"/>',
  shuffle:
    '<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q3 0 4.5-3M14 9q1.5-3 4.5-3H21m-3-3 3 3-3 3"/>',
  expand: '<path d="M3 9V3h6M15 3h6v6m0 6v6h-6m-6 0H3v-6"/>',
  code: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 4V3H3v12h1"/>',
};
export function icon(k, w = 18) {
  if (k === 'spark') return spark;
  return `<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${paths[k] || paths.post}</svg>`;
}
