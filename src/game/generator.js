import { CAPACITY, createState, isCleared, isUniform } from './rules.js';
import { solve } from './solver.js';

export const MAX_STAGE = 30;
const MIN_TYPES = 3;
const MAX_TYPES = 8;
const EMPTY_BRANCHES = 2;

/** 스테이지 번호 → 난이도 설정. 30스테이지에서 8종, 이후는 8종 유지 */
export function stageConfig(stage) {
  const s = Math.min(Math.max(stage, 1), MAX_STAGE);
  const types = Math.round(MIN_TYPES + ((s - 1) * (MAX_TYPES - MIN_TYPES)) / (MAX_STAGE - 1));
  return { types, empties: EMPTY_BRANCHES, capacity: CAPACITY };
}

// 시드 기반 난수: 같은 스테이지는 항상 같은 배치
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function randomState({ types, empties, capacity }, rng) {
  const birds = [];
  for (let t = 0; t < types; t++) for (let k = 0; k < capacity; k++) birds.push(t);
  shuffle(birds, rng);
  const branches = [];
  for (let i = 0; i < types; i++) branches.push(birds.slice(i * capacity, (i + 1) * capacity));
  for (let i = 0; i < empties; i++) branches.push([]);
  return createState(shuffle(branches, rng), capacity);
}

/** 해결 가능함이 Solver로 검증된 스테이지를 생성한다. */
export function generateStage(stage) {
  const config = stageConfig(stage);
  for (let attempt = 0; attempt < 200; attempt++) {
    const rng = mulberry32(stage * 1000 + attempt);
    const state = randomState(config, rng);
    // 시작부터 한 종류로 가득 찬 가지가 있으면 퍼즐이 밋밋하다
    if (state.branches.some((b) => b.length === config.capacity && isUniform(b))) continue;
    if (isCleared(state)) continue;
    if (solve(state) !== null) return state;
  }
  throw new Error(`스테이지 ${stage} 생성 실패`);
}
