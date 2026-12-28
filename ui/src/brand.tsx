export function Brand() {
  return <div className="flex items-center gap-3">
    <svg aria-hidden="true" viewBox="0 0 56 56" className="size-12 shrink-0"><rect width="56" height="56" rx="14" fill="#214334"/><g fill="none" stroke="#edc987" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d="M16 40c9-6 15-14 22-25M24 33c-6-1-7-6-5-10 5 2 7 5 5 10Zm6-6c-5-2-5-6-3-10 4 2 6 5 3 10Zm5-7c-3-3-1-7 3-9 2 4 1 7-3 9ZM25 33c4-5 8-5 13-3-4 5-8 6-13 3Zm5-6c4-5 8-5 12-3-3 4-8 6-12 3Z"/><path d="M13 41h30" opacity=".53"/></g></svg>
    <div><div className="font-display text-[23px] leading-tight font-semibold text-ink">Shadani Bakers</div><div className="text-sm font-medium text-muted">Bakery Ledger</div></div>
  </div>
}

function Wheat({ transform }: { transform: string }) {
  return <g transform={transform}><path d="M0 102Q-4 62 8 3M1 81q-20-5-23-24Q-5 61 1 81ZM1 67q-16-9-17-24Q0 47 1 67ZM3 53q-14-10-12-26Q5 35 3 53ZM5 38q-10-11-7-23Q10 22 5 38ZM7 22q-7-10 3-21 6 12-3 21ZM1 77q5-18 22-22Q20 72 1 77ZM2 62q7-16 22-18Q20 58 2 62ZM4 48q9-16 22-16-6 14-22 16ZM6 34q8-13 18-15-2 11-18 15Z"/></g>
}

export function BakeryArt() {
  return <svg aria-hidden="true" viewBox="0 0 560 310" className="w-full max-w-[520px] text-gold">
    <defs>
      <pattern id="etch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(29)"><path d="M0 0v6" stroke="currentColor" strokeOpacity=".22" strokeWidth="1"/></pattern>
      <pattern id="ledger-rule" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 5h10" stroke="currentColor" strokeOpacity=".16" strokeWidth="1"/></pattern>
    </defs>
    <g fill="none" stroke="currentColor" strokeWidth="1" opacity=".42">
      <ellipse cx="280" cy="250" rx="212" ry="29" strokeDasharray="2 5"/>
      <path d="M23 235h89m333 0h92M35 258h87m314 0h84M125 282h306"/>
      <path d="M64 98h44m-22-22v44m376-41h39m-19-20v40M120 49h16m-8-8v16m305 70h16m-8-8v16"/>
      <circle cx="164" cy="77" r="2"/><circle cx="410" cy="62" r="2"/><circle cx="76" cy="170" r="2"/><circle cx="510" cy="142" r="2"/>
    </g>
    <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <Wheat transform="translate(151 137) rotate(-36) scale(1.26)"/><Wheat transform="translate(405 126) rotate(35) scale(1.2)"/><Wheat transform="translate(451 165) rotate(58) scale(.84)"/>
      <path d="M106 232q20-9 55-6m256 0q25-12 52-11M101 222q15-13 31-13-7 12-31 13Zm358-6q16-11 30-5-12 8-30 5Z"/>
      <path fill="#193b2e" d="M83 232l97-41 101 14 98-15 98 41-8 12-168 33-21-4-21 4-170-31Z"/>
      <path fill="#254b39" d="M83 232l97-49q55 3 100 34 47-30 100-34l97 48q-83-2-197 39-106-39-197-38Z"/>
      <path fill="url(#ledger-rule)" d="M83 232l97-49q55 3 100 34 47-30 100-34l97 48q-83-2-197 39-106-39-197-38Z"/>
      <path d="M280 217v53M95 239q94-4 173 30m196-30q-86-4-172 30M125 222q66-2 124 23m-106-32q66 3 105 23m182-22q-54 2-114 24m130-15q-65 3-129 24" opacity=".77"/>
      <path fill="#254a37" strokeWidth="1.8" d="M148 189c-22-41 27-90 102-103 84-15 157 12 167 56 11 46-49 73-124 83-71 10-126 0-145-36Z"/>
      <path fill="url(#etch)" d="M148 189c-22-41 27-90 102-103 84-15 157 12 167 56 11 46-49 73-124 83-71 10-126 0-145-36Z"/>
      <path d="M153 192c32 28 105 28 164 14 54-13 91-32 99-60M152 157c14-29 57-52 97-60 75-15 147 4 163 36"/>
      <g fill="#dab475" fillOpacity=".33" strokeWidth="1.6">
        <path d="M178 156c4-19 25-35 47-36-12 12-16 22-16 36-10-4-20-3-31 0Z"/>
        <path d="M220 145c9-25 33-41 55-41-14 12-19 28-20 43-12-5-23-5-35-2Z"/>
        <path d="M270 143c7-26 30-44 53-42-12 11-19 27-20 44-11-5-22-5-33-2Z"/>
        <path d="M320 145c4-21 23-37 43-35-10 10-15 23-14 37-11-5-19-4-29-2Z"/>
        <path d="M364 148c2-16 17-27 32-24-9 8-11 16-11 27-7-3-14-4-21-3Z"/>
      </g>
      <path d="M173 175q16 11 57 11m-46-18 7 4m18-10 11 4m24-8 8 4m10 12 15 4m14-20 7 5m16 12 10 2m15-18 9 4m18-7 10 2m-133 37q45 1 91-13m-166 13q22 10 44 10m139-18q23-6 42-21" opacity=".68"/>
    </g>
    <g fill="currentColor" opacity=".85"><path d="M279 44q1 12 12 14-11 2-12 14-2-12-13-14 11-2 13-14Z"/><circle cx="245" cy="62" r="2"/><circle cx="313" cy="62" r="2"/></g>
  </svg>
}
