// 제자리 정리(43)의 그림: 장난감 상자·싱크대·옷걸이(자리), 일회용 컵·컵(물건)
const svg = (vb, body) => `<svg class="rm" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

export const PLACE = { // 자리 이름 → 그림
  '장난감 상자': svg('0 0 120 110', `<circle cx="38" cy="34" r="17" fill="#E53935" stroke="#A81C1C" stroke-width="4"/><path d="M28 28q10-8 20 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>
    <rect x="62" y="14" width="30" height="30" rx="4" fill="#42A5F5" stroke="#1565C0" stroke-width="4" transform="rotate(14 77 29)"/>
    <circle cx="66" cy="30" r="15" fill="#8D6E63" stroke="#5D4037" stroke-width="4"/><circle cx="55" cy="18" r="6" fill="#8D6E63" stroke="#5D4037" stroke-width="3"/><circle cx="77" cy="18" r="6" fill="#8D6E63" stroke="#5D4037" stroke-width="3"/><circle cx="61" cy="30" r="2" fill="#333"/><circle cx="71" cy="30" r="2" fill="#333"/>
    <rect x="8" y="46" width="104" height="14" rx="5" fill="#C27D1A" stroke="#8A5200" stroke-width="4"/>
    <rect x="14" y="58" width="92" height="46" rx="5" fill="#F2B04A" stroke="#8A5200" stroke-width="4"/>
    <path d="M40 60v44M80 60v44" stroke="#D9922B" stroke-width="3"/>
    <path d="M60 68l5 10 11 1-8 7 3 11-11-6-11 6 3-11-8-7 11-1Z" fill="#FFEB3B" stroke="#E0A000" stroke-width="2.5" stroke-linejoin="round"/>`),
  '싱크대': svg('0 0 120 110', `<path d="M60 52V24Q60 8 78 8H88V22" fill="none" stroke="#78909C" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M60 52V24Q60 8 78 8H88V22" fill="none" stroke="#CFD8DC" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M88 32q-4 8 0 10 4-2 0-10Z" fill="#4FC3F7"/><path d="M88 48q-3 6 0 8 3-2 0-8Z" fill="#4FC3F7"/>
    <rect x="6" y="52" width="108" height="14" rx="5" fill="#B0BEC5" stroke="#607D8B" stroke-width="4"/>
    <rect x="22" y="48" width="48" height="8" rx="4" fill="#ECEFF1" stroke="#607D8B" stroke-width="3"/>
    <rect x="12" y="66" width="96" height="40" rx="4" fill="#ECEFF1" stroke="#607D8B" stroke-width="4"/>
    <path d="M60 68v36" stroke="#90A4AE" stroke-width="3"/><circle cx="52" cy="86" r="3.5" fill="#607D8B"/><circle cx="68" cy="86" r="3.5" fill="#607D8B"/>`),
  '옷걸이': svg('0 0 120 110', `<path d="M60 40V28Q60 12 74 12T88 26" fill="none" stroke="#6B6B6B" stroke-width="6" stroke-linecap="round"/>
    <path d="M60 38L12 74Q4 82 16 84H104Q116 82 108 74Z" fill="#E0B070" stroke="#8D6636" stroke-width="5" stroke-linejoin="round"/>
    <path d="M24 76H96" stroke="#B88A4E" stroke-width="3" stroke-linecap="round"/>
    <path d="M40 88q20 10 40 0" fill="none" stroke="none"/>`),
};
export const THING = { // 물건 이름 → 그림 (같은 '컵'이어도 갈 곳이 다르다)
  '컵': svg('0 0 64 64', `<path d="M46 24q16 0 16 12t-16 12" fill="none" stroke="#607D8B" stroke-width="5" stroke-linecap="round"/>
    <path d="M10 14H46V44Q46 56 34 56H22Q10 56 10 44Z" fill="#FFFFFF" stroke="#607D8B" stroke-width="4" stroke-linejoin="round"/>
    <rect x="10" y="26" width="36" height="8" fill="#64B5F6"/><ellipse cx="28" cy="14" rx="18" ry="5" fill="#8D6E63" stroke="#607D8B" stroke-width="3"/>
    <path d="M18 44q4 4 8 0" fill="none" stroke="#B0BEC5" stroke-width="3" stroke-linecap="round"/>`),
  '일회용 컵': svg('0 0 64 64', `<path d="M14 16H50L44 58H20Z" fill="#FFF3E0" stroke="#C97B3D" stroke-width="4" stroke-linejoin="round"/>
    <path d="M17 32H47L45 44H19Z" fill="#E57373"/><rect x="10" y="8" width="44" height="9" rx="4" fill="#A1887F" stroke="#6D4C41" stroke-width="3.5"/>
    <path d="M40 8l6-6" stroke="#6D4C41" stroke-width="4" stroke-linecap="round"/>`),
};
