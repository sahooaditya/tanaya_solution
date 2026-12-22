export function WorkspaceArt({ className = "" }: { className?: string }) {
  return <svg className={className} viewBox="0 0 390 218" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="art-top" x1="87" y1="44" x2="287" y2="154" gradientUnits="userSpaceOnUse">
        <stop stopColor="#E3D8FF"/><stop offset=".48" stopColor="#A990FF"/><stop offset="1" stopColor="#7653E9"/>
      </linearGradient>
      <linearGradient id="art-side" x1="91" y1="115" x2="274" y2="194" gradientUnits="userSpaceOnUse">
        <stop stopColor="#9B7CFA"/><stop offset=".5" stopColor="#6243C4"/><stop offset="1" stopColor="#39267F"/>
      </linearGradient>
      <linearGradient id="art-bar" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#E9FFF7"/><stop offset="1" stopColor="#64E6C4"/>
      </linearGradient>
      <radialGradient id="art-glow"><stop stopColor="#B59AFF" stopOpacity=".5"/><stop offset="1" stopColor="#B59AFF" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="199" cy="125" rx="185" ry="88" fill="url(#art-glow)"/>
    <ellipse cx="199" cy="133" rx="175" ry="60" transform="rotate(-12 199 133)" stroke="#D7C7FF" strokeOpacity=".23" strokeDasharray="4 6"/>
    <ellipse cx="199" cy="133" rx="151" ry="46" transform="rotate(-12 199 133)" stroke="#D7C7FF" strokeOpacity=".18"/>
    <path d="M89 135 189 181Q196 184 203 181L302 133V147Q302 153 295 157L204 201Q197 205 189 201L94 158Q87 155 87 149Z" fill="url(#art-side)"/>
    <path d="m91 130 98-47q8-4 16 0l94 43q8 4 1 9l-96 47q-8 4-16 0l-95-43q-9-4-2-9Z" fill="#7857DB" stroke="#BDA8FF"/>
    <path d="M89 109 189 155Q196 158 203 155L302 107V121Q302 127 295 131L204 175Q197 179 189 175L94 132Q87 129 87 123Z" fill="url(#art-side)"/>
    <path d="m91 104 98-47q8-4 16 0l94 43q8 4 1 9l-96 47q-8 4-16 0l-95-43q-9-4-2-9Z" fill="#9476EF" stroke="#CABAFF"/>
    <path d="M89 81 189 127Q196 130 203 127L302 79V93Q302 99 295 103L204 147Q197 151 189 147L94 104Q87 101 87 95Z" fill="url(#art-side)"/>
    <path d="m91 76 98-47q8-4 16 0l94 43q8 4 1 9l-96 47q-8 4-16 0L93 85q-9-4-2-9Z" fill="url(#art-top)" stroke="#E3D8FF" strokeWidth="1.5"/>
    <path d="m119 78 74-35 79 35-76 37Z" fill="#6B4BCB" fillOpacity=".28" stroke="#F1E8FF" strokeOpacity=".55"/>
    <path d="m141 78 54-26m-39 33 54-26m-39 33 54-26m-39 33 54-26" stroke="#F0E6FF" strokeOpacity=".34"/>
    <path d="m151 79 14-7 13 6-14 7Z" fill="#BBF7E6"/>
    <path d="m173 70 16-8 13 6-16 8Z" fill="#8EEFD2"/>
    <path d="m197 60 17-8 13 6-17 8Z" fill="#D9FFF1"/>
    <path d="m170 91 14-7 13 6-14 7Z" fill="url(#art-bar)"/>
    <path d="m193 80 16-8 13 6-16 8Z" fill="#B7FFE7"/>
    <path d="m218 69 16-8 13 6-16 8Z" fill="#E2FFF4"/>
    <circle cx="58" cy="95" r="5" fill="#82F2D0"/><circle cx="331" cy="119" r="4" fill="#B8A1FF"/>
    <path d="M63 45v14m-7-7h14M324 41v10m-5-5h10" stroke="#C8B7FF" strokeWidth="2" strokeLinecap="round"/>
  </svg>;
}
