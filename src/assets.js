// 그림 파일을 이름으로 찾는다. src/assets/ 안의 파일만 바꾸면 게임에 반영된다 (src/assets/README.md 참고).
const FILES = import.meta.glob('./assets/{birds,ui}/*.{png,PNG,svg}', { eager: true, query: '?url', import: 'default' });

export const BIRD_STATES = ['idle', 'selected', 'done', 'fly'];

/**
 * 파일 목록 { 경로: url } → (이름, 상태) => url
 * PNG(의뢰한 그림)가 SVG(임시 그림)보다 우선하고, 상태 그림이 없으면 같은 형식의 기본(idle) 그림을 쓴다.
 */
export function resolveArt(files) {
  const byType = { png: {}, svg: {} };
  for (const [path, url] of Object.entries(files)) {
    const [, name, ext] = path.match(/([^/]+)\.(\w+)$/);
    byType[ext.toLowerCase()][name] = url;
  }
  const { png, svg } = byType;
  return (name, state) =>
    png[`${name}_${state}`] ?? png[`${name}_idle`] ?? svg[`${name}_${state}`] ?? svg[`${name}_idle`];
}

const art = resolveArt(FILES);

/** type: 새 종류 번호(0부터), state: BIRD_STATES 중 하나 */
export const birdArt = (type, state = 'idle') => art(`bird_${String(type + 1).padStart(2, '0')}`, state);

/** egg_idle, egg_crack, egg_broken, branch_idle, basket_back, basket_front, nest_back, nest_front */
export const uiArt = (name, state) => art(name, state);
