import { useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, KeyRound, LockKeyhole, Mail, ShieldCheck, Wheat } from 'lucide-react'
import { BakeryArt, Brand } from './brand'
import { send } from './api'

export const field = 'min-h-12 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-muted hover:border-[#aab4a8]'
export const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-sm font-bold text-white hover:bg-[#285440] disabled:cursor-not-allowed disabled:opacity-65'
export const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-bold text-ink hover:bg-[#f3f2e9] disabled:cursor-not-allowed disabled:opacity-65'

export { send }

export default function SignIn() {
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError('')
    setBusy(true)
    try {
      await send({ action: 'sign-in', email: form.get('email'), password: form.get('password') })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not connect. Try again.')
      setBusy(false)
    }
  }

  return <main className="grid min-h-svh bg-paper text-ink lg:grid-cols-[.92fr_1.08fr]">
    <section className="flex min-w-0 flex-col px-6 py-7 sm:px-12 sm:py-10 lg:min-h-svh lg:px-[clamp(38px,5.2vw,84px)]">
      <Brand />
      <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-16 lg:py-12">
        <div className="mb-5 flex w-fit items-center gap-2 rounded-full border border-[#dadbd0] bg-[#edeee3] px-3 py-1.5 text-xs font-bold tracking-[.14em] uppercase"><LockKeyhole size={13} aria-hidden="true"/> Private workspace</div>
        <h1 className="font-display text-[clamp(42px,4.4vw,65px)] leading-[1.08] tracking-[-.035em]">Welcome back.</h1>
        <p className="mt-4 max-w-sm text-base leading-7 text-muted">Sign in to manage your daily ledger, track balances, and prepare reports.</p>
        <form className="mt-8 grid gap-5" onSubmit={submit}>
          <label className="grid gap-2 text-sm font-bold">Email address
            <span className="relative"><Mail aria-hidden="true" size={18} className="pointer-events-none absolute top-[17px] left-4 text-muted"/><input className={`${field} min-h-[52px] pl-11`} name="email" type="email" autoComplete="username" maxLength={254} placeholder="you@example.com" required /></span>
          </label>
          <div className="grid gap-2">
            <label htmlFor="password" className="text-sm font-bold">Password</label>
            <div className="relative"><KeyRound aria-hidden="true" size={18} className="pointer-events-none absolute top-[17px] left-4 text-muted"/><input id="password" className={`${field} min-h-[52px] pr-13 pl-11`} name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" required/><button type="button" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} className="absolute top-1 right-1 grid size-11 place-items-center rounded-md text-muted hover:bg-paper" onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div>
          </div>
          {error && <p role="alert" className="rounded-lg bg-[#f8e7e2] p-3 text-sm text-[#8b3429]">{error}</p>}
          <button className={`${primary} mt-1 min-h-[53px] justify-between px-4`} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}<ArrowRight size={18} aria-hidden="true"/></button>
        </form>
        <div className="mt-7 flex items-start gap-2.5 border-t border-line pt-5 text-sm leading-6 text-muted"><ShieldCheck size={18} aria-hidden="true" className="mt-0.5 shrink-0"/><p>Access is by invitation only. Contact your developer if you need help signing in.</p></div>
      </div>
      <footer className="flex items-center gap-3 border-t border-line pt-5 text-sm text-muted"><span>© {new Date().getFullYear()} Shadani Bakers</span><span className="size-1 rounded-full bg-[#758477]" aria-hidden="true"/><span>Internal use only</span></footer>
    </section>
    <aside className="relative isolate m-3 mt-0 flex min-h-[540px] flex-col items-center justify-center overflow-hidden rounded-[24px] bg-forest px-6 py-12 text-center text-white sm:m-5 sm:mt-0 lg:m-5 lg:min-h-[calc(100svh-40px)] lg:px-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_63%,#315640_0%,transparent_63%),linear-gradient(155deg,#214735,#132e25)]"/>
      <div aria-hidden="true" className="pointer-events-none absolute inset-3.5 -z-10 rounded-[17px] border border-[#bca56e]/35 sm:inset-[18px]"/>
      <div aria-hidden="true" className="pointer-events-none absolute inset-[24px] -z-10 rounded-[13px] border border-[#bca56e]/18 max-sm:hidden"/>
      <div className="flex items-center gap-2 text-xs font-bold tracking-[.27em] text-gold uppercase"><span className="h-px w-6 bg-gold/55"/><Wheat size={16}/> The bakery back office <span className="h-px w-6 bg-gold/55"/></div>
      <h2 className="mt-6 font-display text-[clamp(43px,5.4vw,85px)] leading-[1.03] tracking-[-.047em] text-[#fff8e8]">Good bread.<br/><em className="font-medium text-gold">Better books.</em></h2>
      <div className="mt-2 flex w-full justify-center"><BakeryArt/></div>
      <p className="max-w-[330px] text-base leading-7 text-[#e1eadc]">Keep every account and daily transaction in one place, from the first bake to the last sale.</p>
      <div className="mt-7 flex items-center gap-3 text-xs font-bold tracking-[.19em] text-gold uppercase"><span className="h-px w-8 bg-gold/50"/> Shadani Bakers <span className="h-px w-8 bg-gold/50"/></div>
    </aside>
  </main>
}
