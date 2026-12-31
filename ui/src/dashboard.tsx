import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Archive, ArrowDownLeft, ArrowRight, ArrowUpRight, Banknote, BookOpen, CalendarDays, Download, FileSpreadsheet, FileText, LayoutDashboard, List, LogOut, Plus, RotateCcw, Search, Wallet, X } from 'lucide-react'
import { balances, categories, typeLabel, dateKey, money, prettyDate, type Account, type Entry, type LedgerData } from './ledger-model'
import { Brand } from './brand'
import Parties from './parties'
import Items from './items'
import { Chart, Journal, Statements } from './books'
import { groupOf } from './accounting'
import { Actions } from './actions'
import { AccountFields, AccountPicker } from './forms'
import { field, primary, secondary, send } from './sign-in'

const nav = [{ title: 'Overview', icon: LayoutDashboard }, { title: 'Vendors', icon: Wallet }, { title: 'Customers', icon: Wallet }, { title: 'Items', icon: Wallet }, { title: 'Chart of Accounts', icon: Wallet }, { title: 'Journal Entries', icon: Wallet }, { title: 'Statements', icon: Wallet }, { title: 'Accounts', icon: Wallet }, { title: 'Transactions', icon: List }, { title: 'Reports', icon: FileText }] as const
type Tab = typeof nav[number]['title']
type Modal = { kind: 'account' | 'entry' } | { kind: 'archive'; account: Account }
const box = 'min-w-0 rounded-2xl border border-line bg-white'
const tableCell = 'px-4 py-3.5'

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={event => { event.preventDefault(); onClose() }} className="m-auto max-h-[90svh] w-[min(92vw,480px)] overflow-auto rounded-2xl border border-line bg-paper p-6 text-ink shadow-2xl backdrop:bg-[#4a1f1cb8]">
    <div className="mb-5 flex items-center justify-between gap-2"><h2 id="dialog-title" className="font-display text-3xl">{title}</h2><button type="button" className="grid size-11 place-items-center rounded-lg hover:bg-white" onClick={onClose} aria-label="Close dialog"><X size={20}/></button></div>
    {children}
  </dialog>
}

function Empty({ title, detail }: { title: string; detail: string }) {
  return <div className="px-6 py-10 text-center"><div className="mx-auto mb-3 grid size-11 place-items-center rounded-full bg-[#fdeee0]"><BookOpen size={19}/></div><p className="font-bold">{title}</p><p className="mx-auto mt-1 max-w-sm text-sm text-muted">{detail}</p></div>
}

function EntryTable({ rows, accounts, running }: { rows: Entry[]; accounts: Map<string, Account>; running: Map<string, number> }) {
  if (!rows.length) return <Empty title="No transactions to show" detail="Record a transaction or adjust your filters to see entries here." />
  return <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Transactions table">
    <table className="w-full min-w-[640px] text-left text-sm"><thead className="border-y border-line bg-[#faf7f5] text-muted"><tr>{['Date', 'Description', 'Account', 'Change', 'Balance'].map(col => <th key={col} className={`${tableCell} ${['Change','Balance'].includes(col) ? 'text-right' : ''}`} scope="col">{col}</th>)}</tr></thead>
      <tbody className="divide-y divide-line">{rows.map(row => <tr key={row.id}><td className={`${tableCell} whitespace-nowrap`}>{prettyDate(row.date)}</td><td className={`${tableCell} max-w-xs break-words font-bold`}>{row.description}</td><td className={`${tableCell} max-w-40 break-words text-muted`}>{accounts.get(row.account)?.name ?? 'Unknown account'}</td><td className={`${tableCell} text-right font-bold whitespace-nowrap ${row.amount > 0 ? 'text-[#93443f]' : 'text-[#8f432a]'}`}>{row.amount > 0 ? '+' : ''}{money(row.amount)}</td><td className={`${tableCell} text-right whitespace-nowrap`}>{money(running.get(row.id) ?? 0)}</td></tr>)}</tbody></table>
  </div>
}

export default function Dashboard({ data, today }: { data: LedgerData; today: string }) {
  const [tab, setTab] = useState<Tab>('Overview')
  const [modal, setModal] = useState<Modal>()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [archived, setArchived] = useState(false)
  const [accountId, setAccountId] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [reportAccount, setReportAccount] = useState('')
  const [reportStart, setReportStart] = useState('')
  const [reportEnd, setReportEnd] = useState('')
  const active = data.accounts.filter(a => !a.archived)
  const accountMap = new Map(data.accounts.map(a => [a.id, a]))
  const { totals, newest, running } = balances(data)
  const matches = (value: string) => value.toLowerCase().includes(query.trim().toLowerCase())
  const accountRows = data.accounts.filter(a => a.archived === archived && (!category || a.category === category) && matches(`${a.name} ${a.head ?? ''} ${a.branch ?? ''} ${a.city ?? ''} ${a.phone ?? ''}`))
  const entries = newest.filter(e => (!accountId || e.account === accountId) && (!start || e.date >= start) && (!end || e.date <= end) && matches(`${e.description} ${accountMap.get(e.account)?.name ?? ''}`))
  const reportAccounts = data.accounts.filter(a => !reportAccount || reportAccount === a.id)
  const reports = newest.filter(e => (!reportAccount || e.account === reportAccount) && (!reportStart || e.date >= reportStart) && (!reportEnd || e.date <= reportEnd))
  const invalidReport = !!(reportStart && reportEnd && reportStart > reportEnd)
  const title = tab === 'Overview' ? 'Ledger overview' : tab

  function navigate(next: Tab) { setQuery(''); setAccountId(''); setError(''); setNotice(''); setTab(next) }
  function open(next: Modal) { setError(''); setNotice(''); setModal(next) }
  async function perform(payload: Record<string, unknown>, message: string) {
    if (busy) return
    setBusy(true); setError(''); setNotice('')
    try {
      await send(payload)
      if (payload.action === 'sign-out') { return }
      setModal(undefined); setNotice(message)
    } catch (error) { setError(error instanceof Error ? error.message : 'Something went wrong. Try again.') }
    finally { setBusy(false) }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!modal) return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    if (modal.kind === 'archive') void perform({ action: 'archive', account: modal.account.id }, 'Account archived. Its transaction history was kept.')
    else void perform({ ...fields, action: modal.kind }, modal.kind === 'entry' ? 'Transaction recorded.' : 'Account added.')
  }
  async function exportReport(format: 'pdf' | 'xlsx') {
    if (busy || invalidReport) return
    setBusy(true); setError(''); setNotice('')
    try {
      const { downloadReport } = await import('./reports')
      await downloadReport(format, { data, accounts: reportAccounts, entries: [...reports].reverse(), running, start: reportStart, end: reportEnd })
      setNotice('Report downloaded. You can send it to your bakery partners.')
    } catch { setError('The report could not be downloaded. Please try again.') }
    finally { setBusy(false) }
  }
  const accountOptions = (accounts: Account[]) => accounts.map(a => <option key={a.id} value={a.id}>{a.name}{a.archived ? ' (archived)' : ''}</option>)
  return <main className="min-h-svh bg-paper text-ink lg:grid lg:grid-cols-[225px_minmax(0,1fr)]">
    <aside className="border-b border-line bg-[#fbf3ee] px-4 py-4 lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:border-r lg:border-b-0 lg:px-4 lg:py-7">
      <div className="flex items-center justify-between gap-2"><Brand/><button aria-label="Sign out" disabled={busy} className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-white lg:hidden" onClick={() => void perform({ action: 'sign-out' }, '')}><LogOut size={18}/></button></div>
      <div className="mt-7 hidden px-3 text-xs font-bold tracking-[.17em] text-muted uppercase lg:block">Workspace</div>
      <nav aria-label="Ledger sections" className="mt-3 flex flex-wrap gap-1.5 lg:grid">{nav.map(({ title, icon: Icon }) => <button key={title} aria-current={title === tab ? 'page' : undefined} className={`flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-bold ${title === tab ? 'bg-forest text-white' : 'text-muted hover:bg-white'}`} onClick={() => navigate(title)}><Icon size={17}/>{title}</button>)}</nav>
      <div className="mt-auto hidden border-t border-line pt-3 lg:block"><button disabled={busy} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-bold text-muted hover:bg-white" onClick={() => void perform({ action: 'sign-out' }, '')}><LogOut size={17}/> Sign out</button></div>
    </aside>
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-8 sm:py-8 lg:px-10">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div><div className="mb-3 flex items-center gap-2 text-sm font-bold text-muted"><CalendarDays size={16}/>{prettyDate(today)}</div><h1 className="font-display text-[clamp(36px,4vw,56px)] leading-tight tracking-[-.035em]">{title}</h1><p className="mt-2 text-base text-muted">{{ Overview: 'Live cash, bank, vendor and customer balances.', Vendors: 'Vendors, their bills and payments.', Items: 'Your items, their rates and monthly purchases.', 'Chart of Accounts': 'All accounts under their main heads.', 'Journal Entries': 'Post balanced debit and credit entries.', Statements: 'Trial balance, income statement and balance sheet.', Customers: 'Customers, their invoices and receipts.', Accounts: 'Manage customers, vendors, banks, expenses, and other accounts.', Transactions: 'Review entries and running balances by account.', Reports: 'Prepare a branded statement to share with your partners.' }[tab]}</p></div>
        {(tab === 'Accounts' || tab === 'Transactions') && <button className={primary} onClick={() => open({ kind: tab === 'Accounts' || !active.length ? 'account' : 'entry' })}><Plus size={18}/>{tab === 'Accounts' || !active.length ? 'Add account' : 'New transaction'}</button>}
      </header>
      {notice && <p role="status" className="mb-4 rounded-lg bg-[#e8f0e5] p-3 text-sm font-semibold text-[#20563b]">{notice}</p>}
      {error && !modal && <p role="alert" className="mb-4 rounded-lg bg-[#f8e7e2] p-3 text-sm text-[#8b3429]">{error}</p>}
      {tab === 'Overview' && <div className="grid gap-6">
        <section className="rounded-3xl bg-gradient-to-br from-forest via-[#93443f] to-[#c4622d] p-5 text-white shadow-lg sm:p-7">
          <p className="font-tag text-2xl tracking-wider text-gold">The Perfect and Quality Bakers</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{([['Cash and bank', ['Cash', 'Bank']], ['Payable to vendors', ['Vendor']], ['Receivable from customers', ['Customer']], ['Total expenses', ['Expense']]] as const).map(([title, types]) => <div key={title} className="rounded-2xl bg-white/15 p-4"><p className="text-sm">{title}</p><p className="mt-1 text-2xl font-bold break-words">{money(active.filter(a => (types as readonly string[]).includes(groupOf(a) === 'Expense' ? 'Expense' : a.category)).reduce((sum, a) => sum + (totals.get(a.id) ?? 0), 0))}</p></div>)}</div>
        </section>
        {([['Bank accounts and Cash in Hand', ['Cash', 'Bank']], ['Vendors: you have to pay', ['Vendor']], ['Customers: you have to receive', ['Customer']]] as const).map(([heading, types]) => {
          const list = active.filter(a => (types as readonly string[]).includes(a.category))
          return <section key={heading}><h2 className="flex items-center gap-3 font-display text-2xl"><span aria-hidden="true" className="h-7 w-1.5 rounded-full bg-orange"/>{heading}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{list.map(a => <button key={a.id} className={`${box} border-t-4 p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${a.category === 'Vendor' ? 'border-t-[#93443f]' : a.category === 'Customer' ? 'border-t-orange' : 'border-t-[#3b3536]'}`} onClick={() => { navigate(a.category === 'Vendor' ? 'Vendors' : a.category === 'Customer' ? 'Customers' : 'Transactions'); setAccountId(a.id) }}><span aria-hidden="true" className="mb-3 grid size-10 place-items-center rounded-full bg-[#fde6d2] font-bold text-[#93443f]">{a.name.charAt(0).toUpperCase()}</span><span className="block font-bold break-words">{a.name}</span><span className="block text-sm text-muted">{a.company || a.branch || a.category}</span><span className="mt-2 block text-xl font-bold">{money(totals.get(a.id) ?? 0)}</span></button>)}</div>
            {!list.length && <p className="mt-2 text-sm text-muted">Nothing added yet.</p>}</section>
        })}
        {(() => {
          const list = data.accounts.filter(a => groupOf(a) === 'Expense').map(a => ({ a, total: totals.get(a.id) ?? 0, month: data.entries.filter(e => e.account === a.id && e.date.startsWith(today.slice(0, 7))).reduce((s, e) => s + e.amount, 0) })).sort((x, y) => y.total - x.total)
          const max = Math.max(1, ...list.map(x => x.total))
          return <section className={`${box} p-5`}><h2 className="font-display text-2xl">Where the money was spent</h2><p className="text-sm text-muted">This month: {money(list.reduce((s, x) => s + x.month, 0))}</p>
            {list.map(({ a, total, month }) => <div key={a.id} className="mt-4"><div className="flex flex-wrap justify-between gap-2"><span><b>{a.head || a.name}</b> <span className="text-sm text-muted">{a.head ? a.name : ''}</span></span><b>{money(total)}</b></div><div className="mt-1 h-2.5 rounded-full bg-[#fde6d2]"><div className="h-full rounded-full bg-orange" style={{ width: `${Math.max(0, total / max) * 100}%` }}/></div><p className="text-xs text-muted">This month {money(month)}</p></div>)}
            {!list.length && <p className="mt-2 text-sm text-muted">No expenses yet.</p>}</section>
        })()}
      </div>}
      {tab === 'Chart of Accounts' && <Chart data={data}/>}
      {tab === 'Journal Entries' && <Journal data={data} today={today}/>}
      {tab === 'Statements' && <Statements data={data} today={today}/>}
      {tab === 'Items' && <Items data={data} today={today}/>}
      {(tab === 'Vendors' || tab === 'Customers') && <Parties key={tab} kind={tab === 'Vendors' ? 'Vendor' : 'Customer'} data={data} today={today} selected={accountId} onSelect={setAccountId}/>}
      {tab === 'Accounts' && <section className={box}>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <label className="relative flex min-w-0 flex-[1_1_200px] items-center"><Search size={17} className="absolute left-3 text-muted"/><input aria-label="Search accounts" className={`${field} pl-9`} placeholder="Search accounts" value={query} onChange={e => setQuery(e.target.value)}/></label>
          <select aria-label="Account type" className={`${field} w-auto`} value={category} onChange={e => setCategory(e.target.value)}><option value="">All types</option>{categories.map(c => <option key={c} value={c}>{typeLabel(c)}</option>)}</select>
          <button className={secondary} aria-pressed={archived} onClick={() => setArchived(!archived)}><Archive size={16}/>{archived ? 'Showing archived' : 'Show archived'}</button>
        </div>
        {accountRows.length ? <ul className="divide-y divide-line border-t border-line">{accountRows.map(a => <li className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5" key={a.id}>
          <button className="min-h-11 min-w-0 flex-1 text-left" onClick={() => { navigate('Transactions'); setAccountId(a.id) }}><span className="block font-bold break-words">{a.name}</span><span className="block text-sm text-muted">{[typeLabel(a.category), a.head, a.branch, a.city, a.phone, a.address].filter(Boolean).join(' · ')} · Opening {money(a.opening)}</span></button>
          <span className="text-sm font-bold">{money(totals.get(a.id) ?? 0)}</span>
          <Actions kind="account" item={a}/>
          <button disabled={busy} className="grid size-11 place-items-center rounded-lg text-muted hover:bg-paper" aria-label={`${a.archived ? 'Restore' : 'Archive'} ${a.name}`} onClick={() => a.archived ? void perform({ action: 'restore', account: a.id }, 'Account restored.') : open({ kind: 'archive', account: a })}>{a.archived ? <RotateCcw size={18}/> : <Archive size={18}/>}</button>
        </li>)}</ul> : <Empty title={archived ? 'No archived accounts' : 'No accounts to show'} detail="Add your first account or adjust the search and account type filters."/>}
      </section>}
      {tab === 'Transactions' && <section className={box}><div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
        <label className="grid gap-1.5 text-sm font-bold">Search<input className={field} placeholder="Description or account" value={query} onChange={e => setQuery(e.target.value)}/></label>
        <label className="grid gap-1.5 text-sm font-bold">Account<select className={field} value={accountId} onChange={e => setAccountId(e.target.value)}><option value="">All accounts</option>{accountOptions(data.accounts)}</select></label>
        <label className="grid gap-1.5 text-sm font-bold">From<input className={field} type="date" value={start} max={end || undefined} onChange={e => setStart(e.target.value)}/></label>
        <label className="grid gap-1.5 text-sm font-bold">To<input className={field} type="date" value={end} min={start || undefined} onChange={e => setEnd(e.target.value)}/></label>
      </div><ul className="divide-y divide-line border-t border-line">{entries.map(e => <li key={e.id} className="flex flex-wrap items-center gap-3 px-4 py-3"><span className="min-w-0 flex-1"><span className="block font-bold break-words">{accountMap.get(e.account)?.name}</span><span className="block text-sm text-muted break-words">{e.date} · {e.description}</span></span><span className="text-right text-sm"><b className="block">{money(e.amount)}</b><span className="text-muted">Balance {money(running.get(e.id) ?? 0)}</span></span>{e.journal || (e.doc && !e.ref) ? <span className="text-xs text-muted">Edit from its source</span> : <Actions kind="entry" item={e}/>}</li>)}</ul>{!entries.length && <p className="p-4 text-muted">No transactions found.</p>}</section>}
      {tab === 'Reports' && <section className={`${box} p-5 sm:p-7`}><div className="mb-5 flex items-center gap-3"><div className="grid size-11 place-items-center rounded-lg bg-[#fdeee0]"><Download size={19}/></div><div><h2 className="font-display text-2xl">Ledger statement</h2><p className="mt-1 text-sm text-muted">{reports.length} {reports.length === 1 ? 'transaction' : 'transactions'} across {reportAccounts.length} {reportAccounts.length === 1 ? 'account' : 'accounts'}</p></div></div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1.5 text-sm font-bold">Account<select className={field} value={reportAccount} onChange={e => setReportAccount(e.target.value)}><option value="">All accounts</option>{accountOptions(data.accounts)}</select></label>
          <label className="grid gap-1.5 text-sm font-bold">From<input className={field} type="date" value={reportStart} max={reportEnd || undefined} onChange={e => setReportStart(e.target.value)}/></label>
          <label className="grid gap-1.5 text-sm font-bold">To<input className={field} type="date" value={reportEnd} min={reportStart || undefined} onChange={e => setReportEnd(e.target.value)}/></label>
        </div>
        {invalidReport && <p role="alert" className="mt-3 text-sm text-[#8b3429]">The end date must be on or after the start date.</p>}
        <div className="mt-5 flex flex-wrap gap-3"><button className={primary} disabled={busy || invalidReport} onClick={() => void exportReport('xlsx')}><FileSpreadsheet size={17}/> Download Excel</button><button className={secondary} disabled={busy || invalidReport} onClick={() => void exportReport('pdf')}><FileText size={17}/> Download PDF</button></div>
        <p className="mt-4 text-sm text-muted">Share the downloaded file with your partners. It contains a snapshot, not access to the live ledger.</p>
      </section>}
    </div>
    {modal && <Dialog title={modal.kind === 'account' ? 'Add account' : modal.kind === 'entry' ? 'New transaction' : 'Archive account?'} onClose={() => { if (!busy) { setModal(undefined); setError('') } }}>
      <form className="grid gap-4 text-sm" onSubmit={submit}>
        {modal.kind === 'account' && <AccountFields/>}
        {modal.kind === 'entry' && <><AccountPicker accounts={active} initial={accountId}/><label className="grid gap-1.5 font-bold">Date<input className={field} name="date" type="date" defaultValue={today} required/></label><label className="grid gap-1.5 font-bold">Description<textarea className={`${field} py-2.5`} name="description" maxLength={240} required/></label><div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 font-bold">Balance change<select className={field} name="direction"><option value="increase">Increase</option><option value="decrease">Decrease</option></select></label><label className="grid gap-1.5 font-bold">Amount (PKR)<input className={field} name="amount" placeholder="0.00" inputMode="decimal" pattern="[0-9]{1,9}(\.[0-9]{1,2})?" required/></label></div><p className="text-muted">The running balance is calculated automatically in date order.</p></>}
        {modal.kind === 'archive' && <p className="text-muted"><strong className="text-ink">{modal.account.name}</strong> will be removed from active accounts. Its past transactions remain in the ledger, and you can restore it later.</p>}
        {error && <p role="alert" className="rounded-lg bg-[#f8e7e2] p-3 text-[#8b3429]">{error}</p>}
        <div className="mt-1 flex flex-wrap justify-end gap-2"><button type="button" className={secondary} disabled={busy} onClick={() => { setModal(undefined); setError('') }}>Cancel</button><button className={primary} disabled={busy}>{busy ? 'Saving…' : modal.kind === 'archive' ? 'Archive account' : 'Save'}</button></div>
      </form>
    </Dialog>}
  </main>
}
