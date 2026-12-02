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
    <svg className={`bird ${className}`} style={style} viewBox="0 0 64 64" role="img" aria-label={species.name}>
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
