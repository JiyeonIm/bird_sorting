import { describe, expect, it } from 'vitest';
import {
  BASKET, addBranch, applyMove, canMove, createState, isCleared, isDone, isHiddenAt, isUniform, listMoves, shuffleBirds, topGroup,
} from './rules.js';
import { hint, isDeadEnd, solve, stateKey, usefulMoves } from './solver.js';
import { apply, canUndo, move, newGame, restart, undo } from './game.js';
import { mulberry32 } from './random.js';

const S = (...branches) => createState(branches);
const follow = (state, path) => path.reduce((cur, m) => applyMove(cur, ...m).state, state);

describe('topGroup', () => {
  it('바깥쪽 연속 같은 종류를 센다', () => {
    expect(topGroup([1, 0, 2, 2])).toEqual({ type: 2, count: 2 });
    expect(topGroup([3])).toEqual({ type: 3, count: 1 });
    expect(topGroup([])).toBeNull();
  });
  it('알은 묶음에 넣지 않는다', () => {
    expect(topGroup([1, 1, 1, 1], 2)).toEqual({ type: 1, count: 2 });
    expect(topGroup([1, 1, 1, 1], 9)).toEqual({ type: 1, count: 1 });
  });
});

describe('가지 사이 이동', () => {
  const state = S([0, 1], [2, 1], [0], [], [0, 0, 0]);
  it('빈 가지나 같은 종류 위로만 옮길 수 있다', () => {
    expect(canMove(state, 0, 3)).toBe(true);
    expect(canMove(state, 0, 1)).toBe(true);
    expect(canMove(state, 0, 2)).toBe(false);
  });
  it('빈 가지에서, 같은 가지로, 없는 가지로는 옮길 수 없다', () => {
    expect(canMove(state, 3, 0)).toBe(false);
    expect(canMove(state, 0, 0)).toBe(false);
    expect(canMove(state, 0, 9)).toBe(false);
  });
  it('가득 찬 가지로는 옮길 수 없고 불가능한 이동은 null', () => {
    const full = S([1], [0, 2, 1, 1, 1, 1]);
    expect(canMove(full, 0, 1)).toBe(false);
    expect(applyMove(full, 0, 1)).toBeNull();
  });
  it('같은 종류 묶음이 함께, 들어가는 만큼만 이동한다', () => {
    expect(applyMove(S([0, 1, 1], []), 0, 1).state.branches).toEqual([[0], [1, 1]]);
    const r = applyMove(S([0, 1, 1, 1], [2, 1, 1, 1, 1]), 0, 1);
    expect(r.moved).toBe(1);
    expect(r.state.branches).toEqual([[0, 1, 1], [2, 1, 1, 1, 1, 1]]);
  });
  it('6마리가 모이면 잠들어 그 가지를 계속 차지하고, 더는 건드릴 수 없다', () => {
    const r = applyMove(S([1, 0], [0, 0, 0, 0, 0], []), 0, 1);
    expect(r.cleared).toBe(1);
    expect(r.state.branches).toEqual([[1], [0, 0, 0, 0, 0, 0], []]);
    expect(isDone(r.state.branches[1])).toBe(true);
    expect(canMove(r.state, 1, 2)).toBe(false);
    expect(canMove(r.state, 1, BASKET)).toBe(false);
    expect(isCleared(r.state)).toBe(false);
  });
  it('알이 섞인 채로 6마리가 모이면 알도 모두 깨어난다', () => {
    const r = applyMove(createState([[0, 0, 0, 0, 0], [0]], { veil: [3, 0] }), 1, 0);
    expect(r.cleared).toBe(0);
    expect(r.state.veil).toEqual([0, 0]);
  });
  it('입력 state를 바꾸지 않는다', () => {
    const s = createState([[0, 1, 1], []], { veil: [1, 0], basket: [2, null] });
    const before = structuredClone(s);
    applyMove(s, 0, 1);
    applyMove(s, 0, BASKET, 1);
    applyMove(s, BASKET, 1, 0);
    expect(s).toEqual(before);
  });
});

describe('바구니 2개, 하나에 1마리', () => {
  it('처음에는 빈 바구니 2개', () => expect(S([0]).basket).toEqual([null, null]));
  it('묶음을 넣어도 끝의 한 마리만, 고른 바구니에 들어간다', () => {
    const r = applyMove(S([0, 1, 1], []), 0, BASKET, 1);
    expect(r.moved).toBe(1);
    expect(r.state.branches[0]).toEqual([0, 1]);
    expect(r.state.basket).toEqual([null, 1]);
  });
  it('새가 든 바구니에는 넣을 수 없다', () => {
    const s = createState([[0, 1]], { basket: [2, null] });
    expect(canMove(s, 0, BASKET, 0)).toBe(false);
    expect(canMove(s, 0, BASKET, 1)).toBe(true);
    expect(canMove(s, 0, BASKET, 2)).toBe(false); // 세 번째 바구니는 없다
  });
  it('한쪽을 꺼내도 다른 쪽 새는 제자리에 있다', () => {
    const s = createState([[], [2, 1]], { basket: [1, 3] });
    const r = applyMove(s, BASKET, 1, 0);
    expect(r.state.basket).toEqual([null, 3]);
    expect(r.state.branches[1]).toEqual([2, 1, 1]);
  });
  it('0번 종류(첫 번째 새)도 빈 바구니로 착각하지 않는다', () => {
    const s = createState([[], [1]], { basket: [0, null] });
    expect(canMove(s, BASKET, 0, 0)).toBe(true);
    expect(canMove(s, 1, BASKET, 0)).toBe(false);
    expect(isCleared(createState([[]], { basket: [0, null] }))).toBe(false);
  });
  it('바구니의 새는 빈 가지나 같은 종류 위로만 꺼낸다', () => {
    const s = createState([[], [2, 1], [3]], { basket: [0, 1] });
    expect(canMove(s, BASKET, 0, 1)).toBe(true);
    expect(canMove(s, BASKET, 1, 1)).toBe(true);
    expect(canMove(s, BASKET, 1, 0)).toBe(false);
    expect(canMove(s, BASKET, 2, 1)).toBe(false);
  });
  it('바구니에서 꺼내 마지막 6마리가 모이면 클리어된다', () => {
    const r = applyMove(createState([[0, 0, 0, 0, 0]], { basket: [null, 0] }), BASKET, 0, 1);
    expect(r.cleared).toBe(0);
    expect(isCleared(r.state)).toBe(true);
  });
});

describe('알(가려진 새)', () => {
  it('가장 바깥쪽 새는 항상 보인다', () => {
    const s = createState([[0, 1, 2, 3], [0, 1]], { veil: [3, 5] });
    expect([0, 1, 2, 3].map((k) => isHiddenAt(s, 0, k))).toEqual([true, true, true, false]);
    expect(isHiddenAt(s, 1, 1)).toBe(false);
  });
  it('옆 새가 떠나면 하나씩 열린다', () => {
    const r = applyMove(createState([[2, 1, 1, 1], []], { veil: [2, 0] }), 0, 1);
    expect(r.state.branches).toEqual([[2, 1], [1, 1]]);
    expect(isHiddenAt(r.state, 0, 1)).toBe(false);
    expect(isHiddenAt(r.state, 0, 0)).toBe(true);
    expect(r.revealed).toBe(1); // 새로 열린 칸
  });
  it('열린 알이 없으면 revealed는 null', () => {
    expect(applyMove(S([0, 1], []), 0, 1).revealed).toBeNull();
    expect(applyMove(createState([[2, 1, 0], []], { veil: [1, 0] }), 0, 1).revealed).toBeNull();
  });
  it('상태 키는 알의 수가 다르면 다르다', () => {
    const make = (n) => createState([[0, 1, 1], []], { veil: [n, 0] });
    expect(stateKey(make(0))).not.toBe(stateKey(make(2)));
  });
});

describe('가지 추가', () => {
  it('빈 가지가 하나 늘고 바로 쓸 수 있다, 횟수 제한이 없다', () => {
    let s = S([0, 1], [1, 0]);
    for (let i = 0; i < 20; i++) s = addBranch(s);
    expect(s.branches).toHaveLength(22);
    expect(s.veil).toHaveLength(22);
    expect(canMove(s, 0, 21)).toBe(true);
  });
  it('되돌릴 수 있고, 이동 횟수는 늘지 않으며, 다시 시작하면 사라진다', () => {
    const g0 = newGame(S([0, 1], [1, 0]));
    const g1 = apply(g0, addBranch(g0.state));
    expect(g1.moves).toBe(0);
    expect(undo(g1).state).toEqual(g0.state);
    expect(restart(move(g1, 0, 2).game).state).toEqual(g0.state);
  });
});

describe('섞기', () => {
  const state = createState([[0, 1, 2, 0, 1, 2], [2, 1, 0, 2], [1, 0], []], { veil: [2, 1, 0, 0], basket: [1, null] });
  it('알과 바구니, 가지별 마릿수는 그대로 두고 보이는 새만 섞는다', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = shuffleBirds(state, mulberry32(seed));
      expect(s.branches.map((b) => b.length)).toEqual([6, 4, 2, 0]);
      expect(s.branches[0].slice(0, 2)).toEqual([0, 1]);
      expect(s.branches[1][0]).toBe(2);
      expect(s.basket).toEqual([1, null]);
      expect(s.veil).toEqual(state.veil);
      expect(s.branches.flat().sort()).toEqual(state.branches.flat().sort());
      expect(s.branches).not.toEqual(state.branches);
    }
  });
  it('잠든 가지는 섞이지 않는다', () => {
    const s = S([0, 0, 0, 0, 0, 0], [1, 2, 1], [2, 1, 2]);
    for (let seed = 1; seed <= 30; seed++) expect(shuffleBirds(s, mulberry32(seed)).branches[0]).toEqual([0, 0, 0, 0, 0, 0]);
  });
  it('섞기만으로 6마리가 모이지는 않는다', () => {
    const near = S([0, 0, 0, 0, 0, 1], [0], [1, 1, 1, 1, 1]);
    for (let seed = 1; seed <= 100; seed++) {
      const s = shuffleBirds(near, mulberry32(seed));
      if (s) expect(s.branches.some((b) => b.length === 6 && isUniform(b))).toBe(false);
    }
  });
  it('섞어도 달라질 수 없으면 null', () => {
    expect(shuffleBirds(S([0, 0], [0, 0, 0, 0]), mulberry32(1))).toBeNull();
    expect(shuffleBirds(S([], []), mulberry32(1))).toBeNull();
  });
});

describe('되돌리기와 다시 시작', () => {
  it('이동, 바구니, 알 상태까지 되돌린다', () => {
    const g0 = newGame(createState([[0, 1, 1], [1], []], { veil: [1, 0, 0] }));
    const g1 = move(g0, 0, 1).game;
    const g2 = move(g1, 0, BASKET, 1).game;
    expect(g2.moves).toBe(2);
    expect(undo(g2).state).toEqual(g1.state);
    expect(undo(undo(g2)).state).toEqual(g0.state);
    expect(canUndo(g0)).toBe(false);
    expect(undo(g0)).toBe(g0);
  });
  it('다시 시작도 되돌릴 수 있다 (실수로 눌러도 판을 잃지 않는다)', () => {
    const g0 = newGame(S([0, 1], [1], []));
    const g1 = move(g0, 0, 1).game;
    const r = restart(g1);
    expect(r.state).toEqual(g0.state);
    expect(r.moves).toBe(0);
    expect(undo(r).state).toEqual(g1.state);
    expect(undo(r).moves).toBe(1);
    expect(restart(move(r, 0, 1).game).state).toEqual(g0.state);
  });
  it('불가능한 이동은 기록을 늘리지 않는다', () => {
    const g0 = newGame(S([0], [1]));
    expect(move(g0, 0, 1)).toEqual({ game: g0, result: null, trips: [] });
  });
});

describe('Solver', () => {
  it('해법을 따라가면 실제로 클리어된다', () => {
    const s = S([0, 1, 0, 1, 0, 1], [1, 0, 1, 0, 1, 0], []);
    expect(isCleared(follow(s, solve(s)))).toBe(true);
    expect(solve(S([], []))).toEqual([]);
  });
  it('풀 수 없으면 null이고, 가지를 추가하면 풀린다', () => {
    const stuck = createState([[0, 1, 0, 1, 0], [1, 0, 1, 0, 1]].map((b, i) => [...b, 2 + i]), { basket: [4, 5] });
    expect(listMoves(stuck)).toEqual([]);
    expect(solve(stuck)).toBeNull();
    expect(hint(stuck)).toBeNull();
    expect(listMoves(addBranch(stuck)).length).toBeGreaterThan(0);
  });
  it('listMoves의 모든 이동과 힌트는 합법이다', () => {
    const s = createState([[0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 0]], { basket: [null, 1] });
    for (const m of listMoves(s)) expect(canMove(s, ...m)).toBe(true);
    expect(canMove(s, ...hint(s))).toBe(true);
  });
  it('같은 새를 왔다 갔다 옮길 수만 있는 판도 막힌 판으로 안다', () => {
    const shuttle = createState([[0, 1, 0, 1, 5], [1, 0, 1, 0, 5], [2, 3, 2, 3, 2, 4]], { basket: [6, 7] });
    expect(listMoves(shuttle).length).toBeGreaterThan(0);
    expect(isDeadEnd(shuttle)).toBe(true);
    expect(isDeadEnd(S([0, 1, 0, 1, 0, 1], [1, 0, 1, 0, 1, 0], []))).toBe(false);
    expect(isDeadEnd(S([], []))).toBe(false);
  });
  it('탐색 한도에 걸려 모르는 판은 막혔다고 하지 않는다', () => {
    expect(isDeadEnd(S([0, 1, 0, 1, 0, 1], [1, 0, 1, 0, 1, 0], []), { maxNodes: 1 })).toBe(false);
  });
  it('마지막 한 마리를 바구니로 치워 빈 가지를 만드는 해법도 찾는다', () => {
    const s = S([2], [0, 1, 1, 1, 1, 1], [1, 0, 0, 0, 0, 0], [2, 2, 2, 2, 2, 3]);
    expect(usefulMoves(s)).toContainEqual([0, BASKET, 0]);
  });
});
