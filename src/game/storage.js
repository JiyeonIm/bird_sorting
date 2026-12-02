// LocalStorage 저장. 접근 불가/손상 데이터는 기본값으로 안전하게 처리한다.
const KEY = 'birdSorting:v1';

export const DEFAULT_SAVE = { stage: 1, highestStage: 1, bestMoves: {} };

export function loadProgress(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return { ...DEFAULT_SAVE, bestMoves: {} };
    const data = JSON.parse(raw);
    const stage = Number.isInteger(data.stage) && data.stage >= 1 ? data.stage : 1;
    const highestStage = Number.isInteger(data.highestStage) ? Math.max(data.highestStage, stage) : stage;
    const bestMoves = data.bestMoves && typeof data.bestMoves === 'object' ? data.bestMoves : {};
    return { stage, highestStage, bestMoves };
  } catch {
    return { ...DEFAULT_SAVE, bestMoves: {} };
  }
}

export function saveProgress(progress, storage = globalThis.localStorage) {
  try {
    storage?.setItem(KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

/** 스테이지 클리어 기록 반영 → 새 progress */
export function recordClear(progress, stage, moves) {
  const best = progress.bestMoves[stage];
  return {
    stage: stage + 1,
    highestStage: Math.max(progress.highestStage, stage + 1),
    bestMoves: { ...progress.bestMoves, [stage]: best === undefined ? moves : Math.min(best, moves) },
  };
}
