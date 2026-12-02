// design/mockup.html에서 가져온 SVG 심볼. 새 종류는 SPECIES(species.js)와 id가 일치해야 한다.
export const SPRITE_DEFS = `<!-- 공통 눈: 반짝이는 점 눈 -->
    <g id="eyes">
      <circle cx="24" cy="30" r="3.4" fill="#3b2a22"/><circle cx="40" cy="30" r="3.4" fill="#3b2a22"/>
      <circle cx="25.2" cy="28.8" r="1.1" fill="#fff"/><circle cx="41.2" cy="28.8" r="1.1" fill="#fff"/>
    </g>
    <g id="feet" stroke="#e8955f" stroke-width="2.6" stroke-linecap="round" fill="none">
      <path d="M26 54v6M38 54v6"/>
    </g>

    <!-- 1. 참새 (갈색, 동글, 볼 점) -->
    <symbol id="b-sparrow" viewBox="0 0 64 64">
      <use href="#feet"/>
      <ellipse cx="32" cy="36" rx="22" ry="20" fill="#c98f5a"/>
      <ellipse cx="32" cy="42" rx="14" ry="12" fill="#f6e3c4"/>
      <path d="M12 38c-6-2-8 4-6 8 4-1 7-3 8-5z" fill="#a8703f"/>
      <ellipse cx="32" cy="20" rx="14" ry="6" fill="#a8703f" opacity=".0"/>
      <path d="M14 30c2-14 34-14 36 0-6-6-30-6-36 0z" fill="#a8703f"/>
      <use href="#eyes"/>
      <circle cx="19" cy="37" r="4" fill="#ff9f9f" opacity=".7"/><circle cx="45" cy="37" r="4" fill="#ff9f9f" opacity=".7"/>
      <path d="M29 34l3 3 3-3z" fill="#f2a43a"/>
    </symbol>

    <!-- 2. 올빼미 (라벤더, 귀깃, 큰 눈) -->
    <symbol id="b-owl" viewBox="0 0 64 64">
      <use href="#feet"/>
      <path d="M12 18l6 8M52 18l-6 8" stroke="#8a78c8" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="32" cy="35" rx="21" ry="21" fill="#a893e0"/>
      <ellipse cx="32" cy="44" rx="13" ry="11" fill="#e6dcf8"/>
      <path d="M26 41l2 2 2-2M34 41l2 2 2-2M30 47l2 2 2-2" stroke="#a893e0" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      <circle cx="23" cy="29" r="9" fill="#fff"/><circle cx="41" cy="29" r="9" fill="#fff"/>
      <circle cx="24" cy="30" r="5" fill="#3b2a22"/><circle cx="40" cy="30" r="5" fill="#3b2a22"/>
      <circle cx="25.8" cy="28" r="1.7" fill="#fff"/><circle cx="41.8" cy="28" r="1.7" fill="#fff"/>
      <path d="M29 35l3 4 3-4z" fill="#f2b84a"/>
    </symbol>

    <!-- 3. 파랑새 (하늘색, 머리 깃) -->
    <symbol id="b-blue" viewBox="0 0 64 64">
      <use href="#feet"/>
      <path d="M28 14c-2-8 6-10 8-6M34 13c2-7 10-6 8 0" stroke="#4aa3e6" stroke-width="4" fill="none" stroke-linecap="round"/>
      <ellipse cx="32" cy="36" rx="22" ry="20" fill="#6cc0f5"/>
      <ellipse cx="32" cy="43" rx="13" ry="11" fill="#e8f6ff"/>
      <path d="M10 36c-8 0-10 8-6 12 6 0 10-6 10-10z" fill="#4aa3e6"/>
      <path d="M54 36c8 0 10 8 6 12-6 0-10-6-10-10z" fill="#4aa3e6" opacity="0"/>
      <use href="#eyes"/>
      <path d="M29 34l3 4 3-4z" fill="#ffb347"/>
      <circle cx="18" cy="38" r="3.5" fill="#ffb3c7" opacity=".7"/><circle cx="46" cy="38" r="3.5" fill="#ffb3c7" opacity=".7"/>
    </symbol>

    <!-- 4. 오리 (노랑, 납작한 주황 부리) -->
    <symbol id="b-duck" viewBox="0 0 64 64">
      <use href="#feet"/>
      <path d="M32 6c-3 2-3 6 0 7" stroke="#ffc83d" stroke-width="3" fill="none" stroke-linecap="round"/>
      <ellipse cx="32" cy="36" rx="22" ry="20" fill="#ffd95c"/>
      <ellipse cx="14" cy="42" rx="7" ry="9" fill="#ffc83d"/>
      <use href="#eyes"/>
      <ellipse cx="32" cy="39" rx="12" ry="5.5" fill="#ff9f43"/>
      <path d="M22 39h20" stroke="#e2802a" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="17" cy="37" r="3.5" fill="#ff9f9f" opacity=".6"/><circle cx="47" cy="37" r="3.5" fill="#ff9f9f" opacity=".6"/>
    </symbol>

    <!-- 5. 앵무 (산호색, 굽은 부리, 머리 깃 3개) -->
    <symbol id="b-parrot" viewBox="0 0 64 64">
      <use href="#feet"/>
      <path d="M24 16c-4-8 0-12 4-10M32 14c0-8 6-10 8-6M40 16c4-6 10-4 8 2" stroke="#ff6f61" stroke-width="3.6" fill="none" stroke-linecap="round"/>
      <ellipse cx="32" cy="36" rx="22" ry="20" fill="#ff8f7d"/>
      <ellipse cx="32" cy="45" rx="13" ry="9" fill="#ffd1c4"/>
      <path d="M12 38c-6 2-6 10-2 12 4-2 7-6 8-9z" fill="#4cc9a8"/>
      <ellipse cx="32" cy="29" rx="16" ry="11" fill="#fff" opacity=".0"/>
      <circle cx="24" cy="30" r="6" fill="#fff"/><circle cx="40" cy="30" r="6" fill="#fff"/>
      <circle cx="24.6" cy="30.4" r="3.4" fill="#3b2a22"/><circle cx="40.6" cy="30.4" r="3.4" fill="#3b2a22"/>
      <circle cx="25.6" cy="29.2" r="1.1" fill="#fff"/><circle cx="41.6" cy="29.2" r="1.1" fill="#fff"/>
      <path d="M27 35c0-4 10-4 10 0 0 5-3 8-5 8-1 0-2-1-2-2 0-1-3-2-3-6z" fill="#ffe08a" stroke="#e0a93a" stroke-width="1"/>
    </symbol>

    <!-- 6. 공작 (민트, 부채꼴 꼬리) -->
    <symbol id="b-peacock" viewBox="0 0 64 64">
      <use href="#feet"/>
      <g transform="translate(32 40)">
        <path d="M-28 -6c-4-16 8-26 12-24M-14 -14c-4-18 8-24 12-22M0 -16c0-16 10-20 12-16M0 -16" fill="none"/>
      </g>
      <g>
        <ellipse cx="14" cy="34" rx="7" ry="13" fill="#5bc8b0" transform="rotate(-25 14 34)"/>
        <ellipse cx="50" cy="34" rx="7" ry="13" fill="#5bc8b0" transform="rotate(25 50 34)"/>
        <circle cx="10" cy="26" r="3.2" fill="#ffe08a"/><circle cx="54" cy="26" r="3.2" fill="#ffe08a"/>
        <circle cx="10" cy="26" r="1.4" fill="#4a90d9"/><circle cx="54" cy="26" r="1.4" fill="#4a90d9"/>
      </g>
      <circle cx="26" cy="8" r="3" fill="#ffe08a"/><circle cx="32" cy="5" r="3" fill="#ffe08a"/><circle cx="38" cy="8" r="3" fill="#ffe08a"/>
      <path d="M26 11l3 5M32 8v7M38 11l-3 5" stroke="#5bc8b0" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="32" cy="37" rx="19" ry="19" fill="#8fe3cf"/>
      <ellipse cx="32" cy="44" rx="11" ry="10" fill="#e3fbf4"/>
      <use href="#eyes"/>
      <path d="M29 34l3 4 3-4z" fill="#f2a43a"/>
    </symbol>

    <!-- 7. 펭귄 (남색, 하얀 얼굴과 배, 지느러미) -->
    <symbol id="b-penguin" viewBox="0 0 64 64">
      <use href="#feet"/>
      <ellipse cx="32" cy="36" rx="21" ry="21" fill="#5f719a"/>
      <path d="M11 38c-6 2-6 10-2 12 4-2 7-6 8-9z" fill="#4a5a82"/>
      <path d="M53 38c6 2 6 10 2 12-4-2-7-6-8-9z" fill="#4a5a82"/>
      <ellipse cx="32" cy="43" rx="13" ry="12" fill="#fff"/>
      <path d="M15 28c0-8 8-10 17-4 9-6 17-4 17 4 0 8-6 11-17 11S15 36 15 28z" fill="#fff"/>
      <use href="#eyes"/>
      <circle cx="18" cy="36" r="3.5" fill="#ff9f9f" opacity=".7"/><circle cx="46" cy="36" r="3.5" fill="#ff9f9f" opacity=".7"/>
      <path d="M27 34l5 5 5-5z" fill="#ff9f43"/>
    </symbol>

    <!-- 8. 홍학 (분홍, 굽은 부리, 머리 깃) -->
    <symbol id="b-flamingo" viewBox="0 0 64 64">
      <path d="M26 54v6M38 54v6" stroke="#ff8fb0" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <path d="M26 14c2-7 10-7 12 0" stroke="#ff7fab" stroke-width="4" fill="none" stroke-linecap="round"/>
      <ellipse cx="32" cy="36" rx="22" ry="20" fill="#ff9ec1"/>
      <ellipse cx="32" cy="44" rx="13" ry="10" fill="#ffd6e4"/>
      <path d="M10 38c-7-2-9 5-5 10 5-1 9-4 10-7z" fill="#ff7fab"/>
      <use href="#eyes"/>
      <path d="M24 35c0-5 16-5 16 0 0 7-6 10-10 10 1-4-6-4-6-10z" fill="#ffe9f1" stroke="#ff7fab" stroke-width="1"/>
      <path d="M26.5 42c3 2 7 2 9-1l-2 5c-3 1-6 0-7-4z" fill="#3b2a22"/>
    </symbol>

    <!-- UI 아이콘 -->
    <symbol id="i-undo" viewBox="0 0 24 24"><path d="M9 7H4v5M4 12a8 8 0 1 1 3 6.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="i-hint" viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="i-restart" viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.5-5.8M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol>
    <symbol id="i-menu" viewBox="0 0 24 24"><path d="M5 7h14M5 12h14M5 17h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></symbol>`;
