import { useState, type FormEvent } from 'react'
import { balances, money, type LedgerData } from './ledger-model'
import { groups, groupOf, debitNormal, ledger, type GL } from './accounting'
import { field, primary, secondary } from './sign-in'
import { Actions } from './actions'
import { send } from './api'

const box = 'rounded-2xl border border-line bg-white p-5'
const label = 'grid gap-1.5 font-bold'
const message = (e: unknown) => e instanceof Error ? e.message : 'Could not save.'
const Row = ({ a, b, bold }: { a: string; b: string; bold?: boolean }) => <div className={`flex justify-between gap-3 border-t border-line py-2 ${bold ? 'font-bold' : ''}`}><span>{a}</span><span className="text-right">{b}</span></div>

export function Chart({ data }: { data: LedgerData }) {
  const [error, setError] = useState('')
  const { totals } = balances(data)
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget
    try { await send({ ...Object.fromEntries(new FormData(form)), action: 'account', category: 'General' }); form.reset(); setError('') } catch (x) { setError(message(x)) }
  }
  return <div className="grid gap-4">
    <form className={`${box} flex flex-wrap items-end gap-3`} onSubmit={add}>
      <label className={label}>Account name<input className={field} name="name" required /></label>
      <label className={label}>Main head<select className={field} name="group">{groups.map(g => <option key={g}>{g}</option>)}</select></label>
      <label className={label}>Opening balance<input className={field} name="opening" inputMode="decimal" defaultValue="0" /></label>
      <button className={primary}>Add account</button>{error && <p role="alert">{error}</p>}
    </form>
    {groups.map(g => {
      const list = data.accounts.filter(a => groupOf(a) === g && !a.archived)
      return <section key={g} className={box}><h2 className="font-display text-2xl">{g}</h2>
        {list.map(a => <div key={a.id} className="flex flex-wrap items-center gap-3 border-t border-line py-2"><span className="flex-1">{a.name} <span className="text-sm text-muted">{a.category === 'General' ? '' : a.category}</span></span><b>{money(totals.get(a.id) ?? 0)}</b><Actions kind="account" item={a} /></div>)}
        {!list.length && <p className="text-muted">No accounts yet.</p>}</section>
    })}
  </div>
}

export function Journal({ data, today }: { data: LedgerData; today: string }) {
  const blank = { account: '', debit: '', credit: '' }
  const [lines, setLines] = useState([blank, blank])
  const [error, setError] = useState('')
  const sum = (k: 'debit' | 'credit') => lines.reduce((s, l) => s + Math.round((Number(l[k]) || 0) * 100), 0)
  const set = (n: number, v: Partial<typeof blank>) => setLines(lines.map((l, i) => i === n ? { ...l, ...v } : l))
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget
    try { await send({ ...Object.fromEntries(new FormData(form)), action: 'journal', journalLines: lines }); form.reset(); setLines([blank, blank]); setError('') } catch (x) { setError(message(x)) }
  }
  const ids = [...new Set(data.entries.filter(e => e.journal).map(e => e.journal!))].reverse()
  return <div className="grid gap-4">
    <form className={`${box} grid gap-3`} onSubmit={save}>
      <h2 className="font-display text-2xl">New journal entry</h2>
      <label className={label}>Date<input className={field} type="date" name="date" defaultValue={today} required /></label>
      <label className={label}>Narration<input className={field} name="description" required /></label>
      {lines.map((l, n) => <div key={n} className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr]">
        <select aria-label="Account" className={field} value={l.account} onChange={e => set(n, { account: e.target.value })} required><option value="">Select account</option>{data.accounts.filter(a => !a.archived).map(a => <option key={a.id} value={a.id}>{a.name} ({groupOf(a)})</option>)}</select>
        {(['debit', 'credit'] as const).map(k => <input key={k} aria-label={k} placeholder={k === 'debit' ? 'Debit' : 'Credit'} className={field} type="number" step="0.01" min="0" value={l[k]} onChange={e => set(n, { [k]: e.target.value, [k === 'debit' ? 'credit' : 'debit']: '' })} />)}
      </div>)}
      <button type="button" className={`${secondary} justify-self-start`} onClick={() => setLines([...lines, blank])}>Add line</button>
      <p className="font-bold">Debit {money(sum('debit'))} · Credit {money(sum('credit'))}</p>
      {error && <p role="alert" className="text-[#8b3429]">{error}</p>}
      <button className={primary} disabled={!sum('debit') || sum('debit') !== sum('credit')}>Post entry</button>
    </form>
    {ids.map(id => {
      const rows = data.entries.filter(e => e.journal === id)
      return <section key={id} className={box}><div className="flex flex-wrap justify-between gap-2"><b>{id} · {rows[0].date}</b><button className={secondary} onClick={() => void send({ action: 'delete-journal', id }).catch(x => setError(message(x)))}>Delete</button></div><p className="text-sm text-muted">{rows[0].description}</p>
        {rows.map(e => { const a = data.accounts.find(a => a.id === e.account)!; const dr = (e.amount > 0) === debitNormal(groupOf(a)); return <Row key={e.id} a={a.name} b={`${dr ? 'Dr' : 'Cr'} ${money(Math.abs(e.amount))}`} /> })}</section>
    })}
  </div>
}

export function Statements({ data, today }: { data: LedgerData; today: string }) {
  const [kind, setKind] = useState('Trial Balance')
  const [from, setFrom] = useState(`${today.slice(0, 4)}-01-01`)
  const [to, setTo] = useState(today)
  const rows: [string, string, boolean?][] = []
  const total = (list: GL[]) => list.reduce((s, r) => s + r.debit, 0)
  const all = ledger(data, kind === 'Income Statement' ? from : '', to)
  const of = (g: string) => all.filter(r => r.group === g)
  const section = (title: string, list: GL[], sign: number) => { rows.push([title, '', true]); list.forEach(r => rows.push([r.name, money(sign * r.debit)])); rows.push([`Total ${title}`, money(sign * total(list)), true]) }
  const profit = -total([...of('Income'), ...of('Expense')])
  if (kind === 'Trial Balance') {
    all.forEach(r => rows.push([`${r.name} (${r.group})`, `${r.debit > 0 ? 'Dr' : 'Cr'} ${money(Math.abs(r.debit))}`]))
    rows.push(['Total debit', money(total(all.filter(r => r.debit > 0))), true], ['Total credit', money(-total(all.filter(r => r.debit < 0))), true])
  } else if (kind === 'Income Statement') {
    section('Income', of('Income'), -1); section('Expense', of('Expense'), 1)
    rows.push(['Net profit / (loss)', money(profit), true])
  } else {
    const assets = [...of('Current Asset'), ...of('Non-current Asset'), ...of('Contra Asset')]
    section('Current Asset', of('Current Asset'), 1); section('Non-current Asset', of('Non-current Asset'), 1); section('Contra Asset', of('Contra Asset'), 1)
    rows.push(['TOTAL ASSETS', money(total(assets)), true])
    section('Current Liability', of('Current Liability'), -1); section('Non-current Liability', of('Non-current Liability'), -1)
    section('Equity', [...of('Equity'), { name: 'Profit to date', group: 'Equity', debit: -profit }], -1)
    rows.push(['TOTAL LIABILITIES AND EQUITY', money(-total([...of('Current Liability'), ...of('Non-current Liability'), ...of('Equity')]) + profit), true])
  }
  async function pdf() {
    const [{ jsPDF }, { default: table }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
    const p = new jsPDF(), img = new Image(); img.src = '/logo.png'; await img.decode()
    p.addImage(img, 'PNG', 14, 8, 47, 30); p.setFontSize(16); p.text(kind, 196, 22, { align: 'right' })
    p.setFontSize(10); p.text(kind === 'Income Statement' ? `${from} to ${to}` : `As of ${to}`, 196, 30, { align: 'right' })
    table(p, { startY: 42, head: [['Account', 'Amount']], body: rows.map(r => [r[0], r[1].replace(/\u00a0/g, ' ')]), headStyles: { fillColor: [147, 68, 63] } })
    p.save(`${kind.replace(' ', '-')}-${to}.pdf`)
  }
  return <div className="grid gap-4">
    <div className={`${box} flex flex-wrap items-end gap-3`}>
      <label className={label}>Statement<select className={field} value={kind} onChange={e => setKind(e.target.value)}>{['Trial Balance', 'Income Statement', 'Balance Sheet'].map(k => <option key={k}>{k}</option>)}</select></label>
      {kind === 'Income Statement' && <label className={label}>From<input className={field} type="date" value={from} onChange={e => setFrom(e.target.value)} /></label>}
      <label className={label}>{kind === 'Income Statement' ? 'To' : 'As of'}<input className={field} type="date" value={to} onChange={e => setTo(e.target.value)} /></label>
      <button className={primary} onClick={() => void pdf()}>Download PDF</button>
    </div>
    <section className={box}>{rows.map((r, i) => <Row key={i} a={r[0]} b={r[1]} bold={r[2]} />)}</section>
  </div>
}
