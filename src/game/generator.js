import { CAPACITY, createState, isUniform, shuffle } from './rules.js';
import { solve } from './solver.js';
import PRESET from './stages.generated.js';

export const MAX_STAGE = 50;
export const EGG_STAGE = 11; // 알이 처음 나오는 레벨 (안내 문구용)

const MAX_VEIL = 4; // 한 가지에서 알이 될 수 있는 최대 수 (바깥쪽 2마리는 항상 보인다)
const CANDIDATES = 30; // 풀 수 있는 배치를 이만큼 모아 해법이 가장 긴 것을 쓴다
const ATTEMPTS = 400;
const GEN_NODES = 6000; // 후보 하나를 검증할 때의 탐색 한도

// from~to 레벨 사이에서 a → b로 고르게 변하는 값
const ramp = (n, from, to, a, b) => a + ((b - a) * (n - from)) / (to - from);

/**
 * 레벨 번호 → 난이도 (PRD 4절).
 * types: 새 종류 수, empties: 빈 가지 수, veilRatio: 전체 새 중 알의 비율
 */
export function stageConfig(stage) {
  const n = Math.min(Math.max(stage, 1), MAX_STAGE);
  if (n <= 10) return { types: n <= 5 ? 4 : 5, empties: 3, veilRatio: 0 };
  if (n <= 30) return { types: Math.floor(ramp(n, 11, 30, 6, 8.99)), empties: 2, veilRatio: 0.1 };
  return { types: Math.floor(ramp(n, 31, 50, 9, 12.99)), empties: 1, veilRatio: ramp(n, 31, 50, 0.2, 0.3) };
}

// 시드 기반 난수: 같은 시드는 항상 같은 순서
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

function randomState({ types, empties, veilRatio }, rng) {
  const birds = shuffle(Array.from({ length: types * CAPACITY }, (_, i) => i % types), rng);
  const branches = Array.from({ length: types }, (_, i) => birds.slice(i * CAPACITY, (i + 1) * CAPACITY));
  for (let i = 0; i < empties; i++) branches.push([]);
  shuffle(branches, rng);

  const veil = branches.map(() => 0);
  const filled = [...branches.keys()].filter((i) => branches[i].length > 0);
  for (let left = Math.round(birds.length * veilRatio); left > 0;) {
    const i = filled[Math.floor(rng() * filled.length)];
    if (veil[i] < MAX_VEIL) { veil[i]++; left--; }
  }
  return createState(branches, { veil });
}

function search(stage, config) {
  const found = [];
  for (let attempt = 0; attempt < ATTEMPTS && found.length < CANDIDATES; attempt++) {
    const state = randomState(config, mulberry32(stage * 1000 + attempt));
    if (state.branches.some((b) => b.length > 0 && isUniform(b))) continue;
    const path = solve(state, { maxNodes: GEN_NODES });
    if (path) found.push({ state, length: path.length });
  }
  return found.sort((a, b) => b.length - a.length)[0]?.state ?? null;
}

/** 레벨을 새로 만든다 (느려서 scripts/build-stages.mjs만 쓴다). 못 찾으면 빈 가지를 하나 늘린다. */
export function buildStage(stage) {
  const config = stageConfig(stage);
  const state = search(stage, config) ?? search(stage, { ...config, empties: config.empties + 1 });
  if (!state) throw new Error(`레벨 ${stage} 생성 실패`);
  return state;
}

/** 미리 만들어 검증한 레벨. 마지막 레벨을 넘으면 마지막 레벨을 준다. */
export function generateStage(stage) {
  const { branches, veil } = PRESET[Math.min(Math.max(stage, 1), MAX_STAGE)];
  return createState(branches, { veil });
}
