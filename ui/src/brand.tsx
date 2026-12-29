const alt = 'Shadani Bakers – The Perfect and Quality Bakers'

export function Brand() {
  return <img src="/logo.png" alt={alt} width={645} height={412} className="h-auto w-40 shrink-0 lg:w-48 lg:self-center" />
}

export function BakeryArt() {
  return <div className="w-full max-w-[460px] rounded-3xl bg-[#f7f7f7] p-6 shadow-xl"><img src="/logo.png" alt={alt} width={645} height={412} className="h-auto w-full" /></div>
}
