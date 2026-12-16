// 순수 게임 규칙. React/DOM에 의존하지 않는다.
// state = { branches: number[][], basket: (number|null)[], veil: number[] }
// - branches[i]는 안쪽(화면 가장자리) → 바깥쪽(중앙) 순서이며, 마지막 원소가 가장 바깥쪽 새다.
// - basket은 자리가 고정된 바구니들. 하나에 한 마리, 비었으면 null.
// - veil[i] = k이면 가지 i의 안쪽 k마리는 알 속에 있어 정체를 모른다.
//   가장 바깥쪽 새는 항상 보이고, 옆 새가 떠나면 다음 알이 열린다. 알은 묶음으로 움직이지 않는다.
//
// 이동 표기: [from, to, slot]
//   from/to: 가지 인덱스(0~) 또는 BASKET(-1)
//   slot:    from이나 to가 BASKET일 때 몇 번째 바구니인지 (그 외에는 0)

export const CAPACITY = 6;
export const BASKETS = 2;
export const BASKET = -1;

export function createState(branches, { basket, veil } = {}) {
  return {
    branches: branches.map((b) => [...b]),
    basket: basket ? [...basket] : Array(BASKETS).fill(null),
    veil: veil ? [...veil] : branches.map(() => 0),
  };
}

/** 가지 i의 k번째 새가 알 속에 있는가 (가장 바깥쪽 새는 항상 보인다) */
export function isHiddenAt(state, i, k) {
  return k < state.veil[i] && k < state.branches[i].length - 1;
}

/** 가장 바깥쪽에 연속된 같은 종류의 새 묶음. 빈 가지면 null. veil: 알의 수 (알은 묶음에 넣지 않는다) */
export function topGroup(branch, veil = 0) {
  if (branch.length === 0) return null;
  const last = branch.length - 1;
  const type = branch[last];
  let count = 1;
  for (let i = last - 1; i >= veil && branch[i] === type; i--) count++;
  return { type, count };
}

export function isUniform(branch) {
  return branch.length > 0 && branch.every((b) => b === branch[0]);
}

/** 같은 종류 6마리가 모여 잠든 가지인가. 자리를 계속 차지하고, 더는 건드릴 수 없다 */
export const isDone = (branch) => branch.length === CAPACITY && isUniform(branch);

// 옮길 새의 종류. 옮길 새가 없으면 null
function sourceBird(state, from, slot) {
  if (from === BASKET) return state.basket[slot] ?? null;
  const branch = state.branches[from];
  return !branch || isDone(branch) ? null : branch.at(-1) ?? null;
}

/** from → to 이동이 가능한가 */
export function canMove(state, from, to, slot = 0) {
  if (from === to) return false;
  const bird = sourceBird(state, from, slot);
  if (bird === null) return false;
  if (to === BASKET) return state.basket[slot] === null;
  const dst = state.branches[to];
  if (!dst || dst.length >= CAPACITY) return false;
  return dst.length === 0 || dst.at(-1) === bird;
}

/**
 * 이동을 적용한다. 입력 state는 바뀌지 않는다. 불가능한 이동이면 null.
 * 반환: { state, moved, type, cleared, revealed }
 *   cleared:  6마리가 모여 잠든 가지 인덱스 (없으면 null)
 *   revealed: from 가지에서 새로 열린 알의 칸 번호 (없으면 null)
 */
export function applyMove(state, from, to, slot = 0) {
  if (!canMove(state, from, to, slot)) return null;
  const next = createState(state.branches, state);
  const type = sourceBird(state, from, slot);

  let moved = 1;
  let revealed = null;
  if (from === BASKET) {
    next.basket[slot] = null;
  } else {
    const src = next.branches[from];
    if (to !== BASKET) {
      moved = Math.min(topGroup(src, next.veil[from]).count, CAPACITY - next.branches[to].length);
    }
    src.length -= moved;
    const top = src.length - 1;
    if (top >= 0 && top < next.veil[from]) {
      revealed = top;
      next.veil[from] = top;
    }
  }

  let cleared = null;
  if (to === BASKET) {
    next.basket[slot] = type;
  } else {
    for (let i = 0; i < moved; i++) next.branches[to].push(type);
    if (isDone(next.branches[to])) {
      next.veil[to] = 0;
      cleared = to;
    }
  }
  return { state: next, moved, type, cleared, revealed };
}

/** 모든 새가 6마리씩 모였는가 (남은 가지와 바구니는 모두 비어 있다) */
export function isCleared(state) {
  return state.basket.every((b) => b === null) && state.branches.every((b) => b.length === 0 || isDone(b));
}

/** 가능한 모든 이동 [from, to, slot]. 결과가 같은 바구니 이동은 하나만 나열한다. */
export function listMoves(state) {
  const moves = [];
  const add = (from, to, slot) => {
    if (canMove(state, from, to, slot)) moves.push([from, to, slot]);
  };
  const emptyBasket = state.basket.indexOf(null);
  const targets = [...state.branches.keys()];
  for (const from of targets) {
    if (emptyBasket >= 0) add(from, BASKET, emptyBasket);
    for (const to of targets) add(from, to, 0);
  }
  state.basket.forEach((type, k) => {
    if (type === null || state.basket.indexOf(type) !== k) return;
    for (const to of targets) add(BASKET, to, k);
  });
  return moves;
}

/** 빈 가지 하나를 더 놓는다 */
export function addBranch(state) {
  return { ...state, branches: [...state.branches, []], veil: [...state.veil, 0] };
}

const SHUFFLE_TRIES = 50;

/**
 * 보이는 가지 위 새들의 자리를 무작위로 바꾼다. 알, 바구니, 잠든 가지, 가지별 마릿수는 그대로다.
 * 바뀐 배치를 만들 수 없으면 null.
 */
export function shuffleBirds(state, random = Math.random) {
  const spots = state.branches.flatMap((b, i) =>
    b.map((_, k) => [i, k]).filter(([, k]) => !isDone(b) && !isHiddenAt(state, i, k)));
  for (let t = 0; t < SHUFFLE_TRIES; t++) {
    const birds = shuffle(spots.map(([i, k]) => state.branches[i][k]), random);
    const next = createState(state.branches, state);
    spots.forEach(([i, k], n) => { next.branches[i][k] = birds[n]; });
    const changed = spots.some(([i, k]) => next.branches[i][k] !== state.branches[i][k]);
    if (changed && !next.branches.some((b, i) => isDone(b) && !isDone(state.branches[i]))) return next;
  }
  return null;
}

/** 배열을 제자리에서 섞는다 */
export function shuffle(arr, random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
