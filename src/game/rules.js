// 순수 게임 규칙. React/DOM에 의존하지 않는다.
// state = { branches: number[][], capacity, basket: number[], basketCapacity,
//           veil: number[], lockAt: number[], done, basketLockedSlots, basketLockAt }
// branches[i]는 안쪽(화면 가장자리) → 바깥쪽(중앙) 순서이며, 마지막 원소가 가장 바깥쪽 새다.
// basket은 임시 보관함: 순서 없이 아무 종류나 basketCapacity마리까지 담을 수 있다.
//
// 추가 규칙 (모두 기본값이면 기존 규칙과 같다)
// - 가려진 새: veil[i] = k이면 가지 i의 안쪽 k마리는 정체를 알 수 없다(?).
//   가장 바깥쪽 새는 항상 보이고, 바깥쪽 새가 빠져나가면 다음 새가 드러난다.
//   가려진 새는 같은 종류 묶음으로 함께 움직이지 않는다 (드러난 뒤에 따로 옮긴다).
// - 잠긴 가지: lockAt[i] = n이면 새 n종이 날아간 뒤(done >= n)에야 쓸 수 있다.
// - 잠긴 바구니 칸: done >= basketLockAt 이 되기 전까지 basketLockedSlots칸을 쓸 수 없다.
//
// 이동 표기: [from, to, slot]
//   from/to: 가지 인덱스(0~) 또는 BASKET(-1)
//   slot:    from이 BASKET일 때 꺼낼 새의 바구니 칸 번호 (그 외에는 0)

export const CAPACITY = 6;
export const BASKET_CAPACITY = 3;
export const BASKET = -1;

export function createState(branches, capacity = CAPACITY, basket = [], basketCapacity = BASKET_CAPACITY, opts = {}) {
  const zeros = () => branches.map(() => 0);
  return {
    branches: branches.map((b) => [...b]),
    capacity,
    basket: [...basket],
    basketCapacity,
    veil: opts.veil ? [...opts.veil] : zeros(),
    lockAt: opts.lockAt ? [...opts.lockAt] : zeros(),
    done: opts.done ?? 0, // 지금까지 날아간(완성된) 종류 수
    basketLockedSlots: opts.basketLockedSlots ?? 0,
    basketLockAt: opts.basketLockAt ?? 0,
  };
}

/** 가지 i가 아직 잠겨 있는가 */
export function isLocked(state, i) {
  return (state.lockAt?.[i] ?? 0) > (state.done ?? 0);
}

/** 가지 i가 열리려면 더 날려야 하는 종류 수 (열려 있으면 0) */
export function lockRemaining(state, i) {
  return Math.max(0, (state.lockAt?.[i] ?? 0) - (state.done ?? 0));
}

/** 지금 잠겨 있는 바구니 칸 수 */
export function basketLockedNow(state) {
  return (state.basketLockAt ?? 0) > (state.done ?? 0) ? state.basketLockedSlots ?? 0 : 0;
}

/** 지금 실제로 쓸 수 있는 바구니 칸 수 */
export function basketSpace(state) {
  return state.basketCapacity - basketLockedNow(state);
}

/** 가지 i의 k번째 새가 가려져 있는가 (가장 바깥쪽 새는 항상 보인다) */
export function isHiddenAt(state, i, k) {
  const len = state.branches[i].length;
  return k < (state.veil?.[i] ?? 0) && k < len - 1;
}

/**
 * 가장 바깥쪽에 연속된 같은 종류의 새 묶음. 빈 가지면 null.
 * veil: 가려진 안쪽 새 수. 가려진 새는 묶음에 포함하지 않는다.
 */
export function topGroup(branch, veil = 0) {
  if (branch.length === 0) return null;
  const type = branch[branch.length - 1];
  let count = 0;
  for (let i = branch.length - 1; i >= 0 && branch[i] === type; i--) {
    if (i < veil && i !== branch.length - 1) break;
    count++;
  }
  return { type, count };
}

export function isUniform(branch) {
  return branch.length > 0 && branch.every((b) => b === branch[0]);
}

// 옮길 새의 종류. 옮길 새가 없으면 undefined
function sourceBird(state, from, slot) {
  if (from === BASKET) return state.basket[slot];
  const src = state.branches[from];
  return src && src.length > 0 ? src[src.length - 1] : undefined;
}

/** from → to 이동이 가능한가 */
export function canMove(state, from, to, slot = 0) {
  if (from === to) return false;
  const bird = sourceBird(state, from, slot);
  if (bird === undefined) return false;
  if (from !== BASKET && isLocked(state, from)) return false;
  if (to === BASKET) return state.basket.length < basketSpace(state);
  const dst = state.branches[to];
  if (!dst || dst.length >= state.capacity || isLocked(state, to)) return false;
  return dst.length === 0 || dst[dst.length - 1] === bird;
}

/**
 * 이동을 적용한다. 불변: 입력 state는 바뀌지 않는다. 불가능한 이동이면 null.
 * - 가지 → 가지: 바깥쪽의 같은 종류 묶음이 함께 이동 (대상의 남은 칸만큼)
 * - 가지 → 바구니, 바구니 → 가지: 새 1마리
 * 반환: { state, moved, type, cleared } — cleared는 한 종류가 가득 모여 날아간 가지 인덱스(없으면 null)
 */
export function applyMove(state, from, to, slot = 0) {
  if (!canMove(state, from, to, slot)) return null;
  const next = {
    ...state,
    branches: state.branches.map((b) => [...b]),
    basket: [...state.basket],
    veil: [...(state.veil ?? state.branches.map(() => 0))],
  };
  const type = sourceBird(state, from, slot);

  let moved = 1;
  if (from === BASKET) {
    next.basket.splice(slot, 1);
  } else if (to === BASKET) {
    next.branches[from].pop();
  } else {
    const { count } = topGroup(next.branches[from], next.veil[from]);
    moved = Math.min(count, state.capacity - next.branches[to].length);
    next.branches[from].length -= moved;
  }
  if (from !== BASKET) {
    // 바깥쪽 새가 빠져나가면 그다음 새가 드러난다
    next.veil[from] = Math.min(next.veil[from], Math.max(next.branches[from].length - 1, 0));
  }

  let cleared = null;
  if (to === BASKET) {
    next.basket.push(type);
  } else {
    for (let i = 0; i < moved; i++) next.branches[to].push(type);
    if (next.branches[to].length === state.capacity && isUniform(next.branches[to])) {
      next.branches[to] = [];
      next.veil[to] = 0;
      next.done = (state.done ?? 0) + 1;
      cleared = to;
    }
  }
  return { state: next, moved, type, cleared };
}

/** 모든 새가 분류되어 가지와 바구니가 모두 비었는가 */
export function isCleared(state) {
  return state.basket.length === 0 && state.branches.every((b) => b.length === 0);
}

/** 가능한 모든 이동 [from, to, slot]. 바구니에서는 종류당 한 가지 이동만 나열한다. */
export function listMoves(state) {
  const sources = state.branches.map((_, i) => [i, 0]);
  const seen = new Set();
  state.basket.forEach((type, k) => {
    if (!seen.has(type)) {
      seen.add(type);
      sources.push([BASKET, k]);
    }
  });
  const targets = [BASKET, ...state.branches.keys()];

  const moves = [];
  for (const [from, slot] of sources) {
    for (const to of targets) {
      if (canMove(state, from, to, slot)) moves.push([from, to, slot]);
    }
  }
  return moves;
}
