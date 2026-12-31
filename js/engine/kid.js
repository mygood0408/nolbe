// 날씨 옷 입히기(27)의 아이 그림. 옷마다 <g data-k>로 그려 두고, 옷을 입히면 그 층이 나타난다(입거나 쓰거나 든 모습).
const SKIN = '#FFD8B0', LINE = '#C99B6B';
const stripe = (c1, c2) => [0, 1, 2, 3].map(i => `<rect x="${86 + i * 18}" y="142" width="9" height="40" fill="${i % 2 ? c1 : c2}" opacity=".0"/>`).join('');

export const KID = `<svg class="kid" viewBox="0 0 330 540" xmlns="http://www.w3.org/2000/svg">
<g transform="translate(10 44) scale(.9)">
  <g stroke="${LINE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <line x1="96" y1="372" x2="96" y2="470" stroke="${SKIN}" stroke-width="28"/><line x1="144" y1="372" x2="144" y2="470" stroke="${SKIN}" stroke-width="28"/>
    <ellipse cx="96" cy="486" rx="21" ry="11" fill="#FFFFFF"/><ellipse cx="144" cy="486" rx="21" ry="11" fill="#FFFFFF"/>
    <path d="M78 158H162L170 332H70Z" fill="#FFF3E0"/>
    <path d="M70 330H170L176 376H124L120 358L116 376H64Z" fill="#90A4AE"/>
    <line x1="70" y1="172" x2="58" y2="298" stroke="${SKIN}" stroke-width="24"/><line x1="170" y1="172" x2="182" y2="298" stroke="${SKIN}" stroke-width="24"/>
    <circle cx="57" cy="306" r="14" fill="${SKIN}"/><circle cx="183" cy="306" r="14" fill="${SKIN}"/>
    <rect x="108" y="132" width="24" height="26" fill="${SKIN}"/>
    <circle cx="120" cy="90" r="48" fill="${SKIN}"/><circle cx="72" cy="94" r="9" fill="${SKIN}"/><circle cx="168" cy="94" r="9" fill="${SKIN}"/>
    <path d="M70 86C68 40 96 26 120 26s54 14 50 60C152 70 142 58 120 56 98 58 88 70 70 86Z" fill="#6D4C41" stroke="#4E342E"/>
  </g>
  <circle cx="104" cy="94" r="5" fill="#333"/><circle cx="136" cy="94" r="5" fill="#333"/>
  <circle cx="90" cy="108" r="7" fill="#FF9AA2" opacity=".6"/><circle cx="150" cy="108" r="7" fill="#FF9AA2" opacity=".6"/>
  <path d="M106 110Q120 124 134 110" fill="none" stroke="#B0572F" stroke-width="4" stroke-linecap="round"/>

  <g class="wear" data-k="tshirt" stroke="#D84315" stroke-width="3" stroke-linejoin="round">
    <path d="M70 162L96 150Q120 170 144 150L170 162L204 218L176 238L164 216L166 338H74L76 216L64 238L36 218Z" fill="#FF8A65"/>
    <path d="M120 232l7 14 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2Z" fill="#FFEB3B" stroke="#F9A825" stroke-width="2"/>
  </g>
  <g class="wear" data-k="coat" stroke="#283593" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <line x1="72" y1="172" x2="56" y2="300" stroke="#5C6BC0" stroke-width="34"/><line x1="168" y1="172" x2="184" y2="300" stroke="#5C6BC0" stroke-width="34"/>
    <path d="M68 156L96 146H144L172 156L180 352H60Z" fill="#5C6BC0"/>
    <path d="M96 146L120 190 144 146Z" fill="#E8EAF6"/><path d="M120 190V352" fill="none"/>
    <g fill="#FFEB3B" stroke="#F9A825" stroke-width="2"><circle cx="110" cy="232" r="6"/><circle cx="110" cy="272" r="6"/><circle cx="110" cy="312" r="6"/></g>
    <circle cx="56" cy="306" r="15" fill="#8E99DD" stroke="none"/><circle cx="184" cy="306" r="15" fill="#8E99DD" stroke="none"/>
  </g>
  <g class="wear" data-k="scarf" stroke="#B71C1C" stroke-width="3" stroke-linejoin="round">
    <path d="M86 140Q120 168 154 140L158 160Q120 188 82 160Z" fill="#E53935"/>
    <path d="M128 168L156 172L160 244L132 244Z" fill="#E53935"/>
    <path d="M132 190L158 194M132 214L159 218" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
  </g>
  <g class="wear" data-k="glasses" stroke="#111" stroke-width="3" stroke-linejoin="round">
    <rect x="84" y="80" width="34" height="24" rx="10" fill="#263238"/><rect x="122" y="80" width="34" height="24" rx="10" fill="#263238"/>
    <path d="M118 90H122" stroke-width="5"/><path d="M84 88L72 84M156 88L168 84"/>
    <path d="M92 86l10-0" stroke="#78909C" stroke-width="4" stroke-linecap="round"/><path d="M130 86l10 0" stroke="#78909C" stroke-width="4" stroke-linecap="round"/>
  </g>
  <g class="wear" data-k="boots" stroke="#C79A00" stroke-width="3" stroke-linejoin="round">
    <path d="M80 430H112V486Q112 508 92 508H70Q60 508 66 494Z" fill="#FFD54F"/><path d="M128 430H160V486Q160 508 140 508H118Q108 508 114 494Z" fill="#FFD54F" transform="translate(30 0)"/>
    <path d="M80 440H112M158 440H190" stroke="#FFB300" stroke-width="6"/>
  </g>
</g>
<g class="wear" data-k="umbrella" stroke-linecap="round" stroke-linejoin="round">
  <path d="M176 70V330" stroke="#6D4C41" stroke-width="6" fill="none"/><path d="M176 330q0 22-16 22" stroke="#6D4C41" stroke-width="6" fill="none"/>
  <path d="M76 80Q76 8 176 8Q276 8 276 80Q251 62 226 80Q201 62 176 80Q151 62 126 80Q101 62 76 80Z" fill="#E53935" stroke="#B71C1C" stroke-width="4"/>
  <path d="M176 8Q150 40 151 70M176 8Q202 40 201 70M126 20Q112 50 101 66M226 20Q240 50 251 66" fill="none" stroke="#FFCDD2" stroke-width="4" opacity=".7"/>
</g>
</svg>`;
