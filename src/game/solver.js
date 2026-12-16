// 탐색 기반 Solver. 최단 해법이 아니라 "실제로 풀 수 있는 해법"을 빠르게 찾는다.
import { BASKET, applyMove, isCleared, isDone, isUniform, listMoves, shuffleBirds } from './rules.js';

// 가지나 바구니의 순서만 다른 상태는 같은 상태로 취급한다. (알의 수도 상태의 일부)
// Solver는 알 속 새의 정체를 알고 푼다: 풀 수 있음이 보장되고, 힌트도 실제 해법을 따른다.
export function stateKey(state) {
  const branches = state.branches.map((b, i) => `${b.join(',')}/${state.veil[i]}`).sort().join('|');
  return `${branches}#${[...state.basket].sort().join(',')}`;
}

// 휴리스틱: 종류가 섞인 정도 (작을수록 정리된 상태)
function heuristic(state) {
  let h = 0;
  for (const b of state.branches) {
    if (b.length === 0 || isDone(b)) continue;
    for (let i = 1; i < b.length; i++) if (b[i] !== b[i - 1]) h += 2;
    h += 1; // 남아 있는 새 묶음
  }
  h += state.basket.filter((b) => b !== null).length * 3; // 바구니는 가급적 덜 쓰는 쪽을 선호
  return h;
}

class MinHeap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(item) {
    const a = this.a;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].f <= a[i].f) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && a[l].f < a[m].f) m = l;
        if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

/** 의미 없는 이동(이미 한 종류만 있는 가지를 통째로 빈 가지로 옮기기)은 제외한 이동 목록 */
export function usefulMoves(state) {
  return listMoves(state).filter(([from, to]) =>
    from === BASKET || to === BASKET || state.branches[to].length > 0 || !isUniform(state.branches[from]));
}

// 한 종류만 있는 가지에서 바구니로 빼는 이동까지 제외한 목록. 대부분의 판에서 훨씬 빨리 풀린다
const quickMoves = (state) => usefulMoves(state).filter(([from, to]) => to !== BASKET || !isUniform(state.branches[from]));

function pathOf(node) {
  const moves = [];
  for (let n = node; n.parent; n = n.parent) moves.push(n.move);
  return moves.reverse();
}

/**
 * state를 클리어하는 이동 목록을 찾는다.
 * 반환: { path, exhausted } — path는 [[from, to, slot], ...] 또는 null,
 * exhausted는 갈 수 있는 모든 상태를 다 봤는가 (maxNodes에 걸려 멈췄으면 false)
 */
function search(state, maxNodes, movesOf = usefulMoves) {
  if (isCleared(state)) return { path: [], exhausted: false };
  const heap = new MinHeap();
  const seen = new Set([stateKey(state)]);
  heap.push({ f: heuristic(state), node: { state, parent: null, move: null, depth: 0 } });

  for (let expanded = 0; heap.size > 0; expanded++) {
    if (expanded >= maxNodes) return { path: null, exhausted: false };
    const { node } = heap.pop();
    for (const move of movesOf(node.state)) {
      const next = applyMove(node.state, ...move).state;
      const child = { state: next, parent: node, move, depth: node.depth + 1 };
      if (isCleared(next)) return { path: pathOf(child), exhausted: false };
      const key = stateKey(next);
      if (seen.has(key)) continue;
      seen.add(key);
      heap.push({ f: heuristic(next) * 10 + child.depth, node: child });
    }
  }
  return { path: null, exhausted: true };
}

/** 해법. 이미 클리어면 [], 못 찾으면(또는 maxNodes 초과) null */
export function solve(state, { maxNodes = 30000 } = {}) {
  return search(state, maxNodes, quickMoves).path ?? search(state, maxNodes).path;
}

/** 어떻게 옮겨도 클리어할 수 없는 것이 확실한가 (가지 추가나 섞기가 필요하다) */
export function isDeadEnd(state, { maxNodes = 3000 } = {}) {
  return search(state, maxNodes).exhausted;
}

const HINT_NODES = 8000; // 폰에서 화면이 멈춘 듯 느껴지지 않을 만큼
let plan = new Map(); // 마지막 힌트의 해법: 지나갈 상태 → 다음 이동. 힌트를 따라가는 동안은 다시 찾지 않는다

/** 힌트: 현재 상태에서 해결로 이어지는 다음 이동. 못 찾으면 null */
export function hint(state) {
  const key = JSON.stringify(state);
  if (!plan.has(key)) {
    plan = new Map();
    let cur = state;
    for (const move of solve(state, { maxNodes: HINT_NODES }) ?? []) {
      plan.set(JSON.stringify(cur), move);
      cur = applyMove(cur, ...move).state;
    }
  }
  return plan.get(key) ?? null;
}

/** 섞기: 몇 번 섞어 보고 풀 수 있는 배치를 우선 고른다. 섞을 수 없으면 null */
export function shuffleSolvable(state, random = Math.random, { tries = 6, maxNodes = 1500 } = {}) {
  let last = null;
  for (let i = 0; i < tries; i++) {
    const next = shuffleBirds(state, random);
    if (!next) return last;
    last = next;
    if (solve(next, { maxNodes })) return next;
  }
  return last;
}
