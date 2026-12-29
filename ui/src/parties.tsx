import { useState, type FormEvent } from 'react'
import { balances, money, prettyDate, type Account, type Doc, type LedgerData } from './ledger-model'
import { AccountFields } from './forms'
import { Dialog } from './dashboard'
import { field, primary, secondary } from './sign-in'
import { send } from './api'
import { printDoc, printStatement } from './pdf'
import { Actions } from './actions'
import { BillLines } from './items'

type Modal = { kind: 'party' } | { kind: 'doc'; doc?: Doc } | { kind: 'pay'; doc: Doc }
const label = 'grid gap-1.5 font-bold'
const box = 'rounded-2xl border border-line bg-white p-5'

export default function Parties({ kind, data, today, selected, onSelect }: { kind: 'Vendor' | 'Customer'; data: LedgerData; today: string; selected: string; onSelect: (id: string) => void }) {
  const [modal, setModal] = useState<Modal>()
  const [error, setError] = useState('')
  const vendor = kind === 'Vendor'
  const noun = vendor ? 'Bill' : 'Invoice'
  const { totals } = balances(data)
  const parties = data.accounts.filter(a => a.category === kind && !a.archived)
  const party = parties.find(a => a.id === selected)
  const money_accounts = data.accounts.filter(a => (a.category === 'Cash' || a.category === 'Bank') && !a.archived)
  const nameOf = (id?: string) => data.accounts.find(a => a.id === id)?.name ?? ''
  const paymentsOf = (d: Doc) => data.entries.filter(e => e.doc === d.id && e.account === d.party && e.amount < 0)
  const due = (d: Doc) => d.amount + paymentsOf(d).reduce((s, e) => s + e.amount, 0)
  const close = () => { setModal(undefined); setError('') }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    try {
      if (modal?.kind === 'party') await send({ ...fields, action: 'account' })
      else if (modal?.kind === 'doc') await send({ ...fields, action: modal.doc ? 'update-doc' : 'doc', id: modal.doc?.id, party: party!.id })
      else if (modal?.kind === 'pay') await send({ ...fields, action: 'pay', doc: modal.doc.id })
      close()
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save.') }
  }

  return <div className="grid gap-4">
    <div className="flex flex-wrap gap-2">
      {party ? <><button className={secondary} onClick={() => onSelect('')}>All {kind.toLowerCase()}s</button><button className={primary} onClick={() => setModal({ kind: 'doc' })}>Add {noun.toLowerCase()}</button><button className={secondary} onClick={() => void printStatement(party, data)}>Statement PDF</button><Actions kind="account" item={party}/></>
        : <button className={primary} onClick={() => setModal({ kind: 'party' })}>Add {kind.toLowerCase()}</button>}
    </div>
    {!party && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{parties.map(a => <button key={a.id} className={`${box} text-left`} onClick={() => onSelect(a.id)}>
      <span className="block font-bold">{a.name}</span><span className="block text-sm text-muted">{[a.company, a.city, a.phone].filter(Boolean).join(' · ')}</span>
      <span className="mt-3 block text-sm text-muted">{vendor ? 'You have to pay' : 'You have to receive'}</span><span className="block text-xl font-bold">{money(totals.get(a.id) ?? 0)}</span></button>)}
      {!parties.length && <p className="text-muted">No {kind.toLowerCase()}s yet.</p>}</div>}
    {party && <>
      <section className={box}><h2 className="font-display text-2xl">{party.name}</h2><p className="text-sm text-muted">{[party.company, party.email, party.phone, party.city].filter(Boolean).join(' · ')}</p><p className="mt-2 font-bold">Outstanding: {money(totals.get(party.id) ?? 0)}</p>{!!party.opening && <p className="text-sm text-muted">Includes opening balance {money(party.opening)}</p>}</section>
      {data.docs.filter(d => d.party === party.id).map(d => {
        const left = due(d), paid = paymentsOf(d)
        const status = left <= 0 ? 'Paid' : paid.length ? 'Partially paid' : d.due < today ? 'Overdue' : 'Unpaid'
        return <section key={d.id} className={box}>
          <div className="flex flex-wrap justify-between gap-2"><b>{noun} {d.number}</b><span className={`rounded-full px-3 py-1 text-sm font-bold ${left <= 0 ? 'bg-[#e8f0e5] text-[#20563b]' : 'bg-[#f6eddb] text-[#785019]'}`}>{status}</span></div><div className="mt-2 flex justify-end">{d.items && <button className={secondary} onClick={() => setModal({ kind: 'doc', doc: d })}>Edit bill</button>}<Actions kind="doc" item={d} noEdit={!!d.items}/></div>
          <p className="text-sm">{d.description}</p>{d.items?.map((l, n) => <p key={n} className="text-sm">{l.name}: {l.qty} {l.unit} × {money(l.rate)} = {money(Math.round(l.qty * l.rate))}</p>)}<p className="text-sm text-muted">Date {prettyDate(d.date)} · Due {prettyDate(d.due)}</p>
          <p className="mt-2 font-bold">Amount {money(d.amount)} · Remaining {money(left)}</p>
          {paid.map(e => <p key={e.id} className="mt-1 flex flex-wrap items-center gap-2 text-sm">{money(-e.amount)} {vendor ? 'paid from' : 'received in'} {nameOf(e.via)} on {prettyDate(e.date)}
            {!vendor && <button className="font-bold underline" onClick={() => void printDoc(party, d, data, true)}>Receipt PDF</button>}<Actions kind="entry" item={e}/></p>)}
          <div className="mt-3 flex flex-wrap gap-2">{left > 0 && <button className={primary} onClick={() => setModal({ kind: 'pay', doc: d })}>{vendor ? 'Pay bill' : 'Receive payment'}</button>}<button className={secondary} onClick={() => void printDoc(party, d, data)}>{noun} PDF</button></div>
        </section>
      })}
      {!data.docs.some(d => d.party === party.id) && <p className="text-muted">No {noun.toLowerCase()}s yet.</p>}
    </>}
    {modal && <Dialog title={modal.kind === 'party' ? `Add ${kind.toLowerCase()}` : modal.kind === 'doc' ? `Add ${noun.toLowerCase()}` : `${noun} ${modal.doc.number}`} onClose={close}>
      <form className="grid gap-4 text-sm" onSubmit={submit}>
        {modal.kind === 'party' && <AccountFields only={kind} />}
        {modal.kind === 'doc' && <>
          <label className={label}>{noun} No<input className={field} name="number" defaultValue={modal.doc?.number} maxLength={30} required /></label>
          <label className={label}>{noun} date<input className={field} name="date" type="date" defaultValue={modal.doc?.date ?? today} required /></label>
          <label className={label}>Due date<input className={field} name="due" type="date" defaultValue={modal.doc?.due ?? today} required /></label>
          {vendor ? <><BillLines items={data.items} initial={modal.doc?.items} /><label className={label}>Note (optional)<input className={field} name="description" maxLength={240} defaultValue={modal.doc?.description} /></label></> : <>
          <label className={label}>Description<textarea className={`${field} py-2.5`} name="description" maxLength={240} required /></label>
          <label className={label}>Amount (PKR)<input className={field} name="amount" inputMode="decimal" required /></label></>}</>}
        {modal.kind === 'pay' && <>
          <p>Remaining: <b>{money(due(modal.doc))}</b></p>
          <label className={label}>{vendor ? 'Pay from' : 'Receive in'}<select className={field} name="via" required defaultValue=""><option value="" disabled>Select cash or bank</option>{money_accounts.map(a => <option key={a.id} value={a.id}>{a.category}: {a.name} ({money(totals.get(a.id) ?? 0)})</option>)}</select></label>
          <label className={label}>Payment date<input className={field} name="date" type="date" defaultValue={today} required /></label>
          <label className={label}>Amount (PKR)<input className={field} name="amount" inputMode="decimal" defaultValue={(due(modal.doc) / 100).toFixed(2)} required /></label></>}
        {error && <p role="alert" className="text-[#8b3429]">{error}</p>}
        <button className={primary}>Save</button>
      </form>
    </Dialog>}
  </div>
}
