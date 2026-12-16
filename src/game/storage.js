// LocalStorage 저장. 접근 불가/손상 데이터는 기본값으로 안전하게 처리한다.
const KEY = 'birdSorting:v1';

// highestStage: 열린 가장 높은 레벨, codex: { 새 id: 모은 횟수 }, undoLimit: 되돌리기 횟수 제한을 켰는가
export const DEFAULT_SAVE = { highestStage: 1, codex: {}, undoLimit: false };

const isCount = (n) => Number.isInteger(n) && n >= 1;

export function loadProgress(storage) {
  try {
    const data = JSON.parse((storage ?? globalThis.localStorage).getItem(KEY)) ?? {};
    return {
      highestStage: isCount(data.highestStage) ? data.highestStage : 1,
      codex: Object.fromEntries(Object.entries(data.codex ?? {}).filter(([id, n]) => Number.isNaN(Number(id)) && isCount(n))),
      undoLimit: data.undoLimit === true,
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function saveProgress(progress, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

/** 클리어 기록 반영 → 새 progress (다음 레벨이 열린다) */
export function recordClear(progress, stage) {
  return { ...progress, highestStage: Math.max(progress.highestStage, stage + 1) };
}
