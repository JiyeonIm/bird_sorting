// 탐색 기반 Solver. 최단 해법이 아니라 "실제로 풀 수 있는 해법"을 빠르게 찾는다.
import { BASKET, applyMove, isCleared, isUniform, listMoves, shuffleBirds } from './rules.js';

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
    if (b.length === 0) continue;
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

/** 의미 없는 이동(이미 한 종류로 찬 가지를 빈 가지나 바구니로 옮기기)은 제외한 이동 목록 */
export function usefulMoves(state) {
  return listMoves(state).filter(([from, to]) => {
    if (from === BASKET) return true;
    if (!isUniform(state.branches[from])) return true;
    return !(to === BASKET || state.branches[to].length === 0);
  });
}

function pathOf(node) {
  const moves = [];
  for (let n = node; n.parent; n = n.parent) moves.push(n.move);
  return moves.reverse();
}

/**
 * state를 클리어하는 이동 목록 [[from, to, slot], ...]을 반환한다.
 * 이미 클리어면 [], 못 찾으면(또는 maxNodes 초과) null.
 */
export function solve(state, { maxNodes = 30000 } = {}) {
  if (isCleared(state)) return [];
  const heap = new MinHeap();
  const seen = new Set([stateKey(state)]);
  heap.push({ f: heuristic(state), node: { state, parent: null, move: null, depth: 0 } });

  let expanded = 0;
  while (heap.size > 0 && expanded < maxNodes) {
    const { node } = heap.pop();
    expanded++;
    for (const [from, to, slot] of usefulMoves(node.state)) {
      const next = applyMove(node.state, from, to, slot).state;
      const child = { state: next, parent: node, move: [from, to, slot], depth: node.depth + 1 };
      if (isCleared(next)) return pathOf(child);
      const key = stateKey(next);
      if (seen.has(key)) continue;
      seen.add(key);
      heap.push({ f: heuristic(next) * 10 + child.depth, node: child });
    }
  }
  return null;
}

/** 힌트: 현재 상태에서 해결로 이어지는 다음 이동. 없으면 null */
export function hint(state, options) {
  const path = solve(state, options);
  return path && path.length > 0 ? path[0] : null;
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
