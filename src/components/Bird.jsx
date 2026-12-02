import { SPECIES } from './species.js';
import { SPRITE_DEFS } from './spriteDefs.js';

/** 앱 최상단에 한 번만 렌더링: 모든 새/아이콘 SVG 심볼 정의 */
export function SpriteDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: `<defs>${SPRITE_DEFS}</defs>` }} />
  );
}

export function Bird({ type, className = '', style }) {
  const species = SPECIES[type];
  return (
    <svg className={`bird ${className}`} style={style} viewBox="4 2 56 58" role="img" aria-label={species.name}>
      <use href={`#b-${species.id}`} />
    </svg>
  );
}

export function Icon({ name }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  );
}

/** 정체를 알 수 없는 가려진 새: 그림자 같은 실루엣에 물음표 */
export function HiddenBird({ className = '' }) {
  return (
    <svg className={`bird hidden-bird ${className}`} viewBox="4 2 56 58" role="img" aria-label="가려진 새">
      <path d="M32 9C20 9 12 19 12 32c0 12 8 21 20 21s20-9 20-21C52 19 44 9 32 9Z" fill="#9aa7bd" stroke="#74829c" strokeWidth="3" />
      <ellipse cx="24" cy="21" rx="6" ry="4" fill="#fff" opacity="0.28" transform="rotate(-25 24 21)" />
      <text x="32" y="43" textAnchor="middle" fontSize="28" fontWeight="800" fill="#fff" fontFamily="inherit">?</text>
    </svg>
  );
}

/** 자물쇠. count가 있으면 그 수만큼 새 종류를 더 모아야 열린다는 뜻 */
export function Lock({ count, className = '' }) {
  return (
    <span className={`lock ${className}`} aria-label={`잠김: 새 ${count}종을 더 모으면 열려요`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#7d6a58" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="4.5" y="10.5" width="15" height="11" rx="3" fill="#f2b84b" stroke="#b9822a" strokeWidth="1.8" />
        <circle cx="12" cy="15.5" r="1.7" fill="#7d4f12" />
      </svg>
      {count > 0 && <b>{count}</b>}
    </span>
  );
}
