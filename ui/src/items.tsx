import { useState } from 'react'
import { money, type Doc, type Item, type LedgerData, type Line } from './ledger-model'
import { field, primary, secondary } from './sign-in'
import { send } from './api'

const units = ['kg', 'gram', 'litre', 'piece', 'dozen', 'bag', 'carton', 'packet']
const label = 'grid gap-1.5 font-bold'
const box = 'rounded-2xl border border-line bg-white p-5'
const message = (e: unknown) => e instanceof Error ? e.message : 'Could not save.'

// Deliberately not a <form>, so it can sit inside the bill form
function ItemEditor({ item, name = '', onDone }: { item?: Item; name?: string; onDone: (id?: string) => void }) {
  const [v, setV] = useState({ name: item?.name ?? name, unit: item?.unit ?? 'kg', rate: item ? (item.rate / 100).toFixed(2) : '' })
  const [error, setError] = useState('')
  async function save() {
    const id = item?.id ?? crypto.randomUUID()
    try { await send({ action: 'item', id, ...v }); onDone(id) } catch (e) { setError(message(e)) }
  }
  return <div className="grid gap-3 rounded-xl border-2 border-orange bg-white p-4" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void save() } }}>
    <b>{item ? 'Edit item' : 'New item'}</b>
    <label className={label}>Item name<input className={field} value={v.name} onChange={e => setV({ ...v, name: e.target.value })} /></label>
    <label className={label}>Weight / unit<select className={field} value={v.unit} onChange={e => setV({ ...v, unit: e.target.value })}>{units.map(u => <option key={u}>{u}</option>)}</select></label>
    <label className={label}>Price per {v.unit} (PKR)<input className={field} inputMode="decimal" value={v.rate} onChange={e => setV({ ...v, rate: e.target.value })} /></label>
    {error && <p role="alert" className="text-[#8b3429]">{error}</p>}
    <div className="flex gap-2"><button type="button" className={primary} onClick={() => void save()}>Save item</button><button type="button" className={secondary} onClick={() => onDone()}>Cancel</button></div>
  </div>
}

export function BillLines({ items, initial = [] }: { items: Item[]; initial?: Line[] }) {
  const [lines, setLines] = useState(initial.map(l => ({ item: l.item, name: l.name, unit: l.unit, qty: String(l.qty), rate: (l.rate / 100).toFixed(2) })))
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState('')
  // A newly saved item appears in `items` on the next render
  const fresh = items.find(i => i.id === picked)
  if (fresh) { setPicked(''); add(fresh) }
  function add(i: Item) { setLines(l => [...l, { item: i.id, name: i.name, unit: i.unit, qty: '', rate: (i.rate / 100).toFixed(2) }]); setSearch('') }
  const found = items.filter(i => i.name.toLowerCase().includes(search.trim().toLowerCase()))
  const total = lines.reduce((s, l) => s + Math.round((Number(l.qty) || 0) * Math.round((Number(l.rate) || 0) * 100)), 0)
  return <div className="grid gap-3">
    <div className="relative" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }} onKeyDown={e => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false) } }}>
      <label className={label}>Which item did you buy?<input className={field} value={search} placeholder="Select or type item name" autoComplete="off" aria-expanded={open} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onChange={e => { setSearch(e.target.value); setOpen(true); setAdding(false) }} onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }} /></label>
      {open && <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-xl border border-line bg-white shadow-lg">
        {found.map(i => <button type="button" key={i.id} className="flex w-full justify-between gap-3 border-b border-line px-3 py-2.5 text-left hover:bg-[#fde6d2] focus:bg-[#fde6d2]" onMouseDown={e => e.preventDefault()} onClick={() => { add(i); setOpen(false) }}><span className="font-bold">{i.name}</span><span className="text-muted">{money(i.rate)}/{i.unit}</span></button>)}
        {!found.length && <p className="px-3 py-2.5 text-muted">{search ? `“${search}” is not in your items.` : 'No items yet.'}</p>}
        <button type="button" className="sticky bottom-0 w-full bg-white px-3 py-2.5 text-left font-bold text-[#93443f]" onMouseDown={e => e.preventDefault()} onClick={() => { setAdding(true); setOpen(false) }}>+ Add new item</button>
      </div>}
    </div>
    {adding && <ItemEditor name={search} onDone={id => { setAdding(false); if (id) setPicked(id) }} />}
    {lines.map((l, n) => <div key={n} className="grid grid-cols-2 gap-2 rounded-xl border border-line p-3">
      <b className="col-span-2 flex justify-between">{l.name}<button type="button" className="underline" onClick={() => setLines(lines.filter((_, k) => k !== n))}>Remove</button></b>
      {(['qty', 'rate'] as const).map(k => <label key={k} className={label}>{k === 'qty' ? `Quantity (${l.unit})` : `Rate per ${l.unit}`}<input className={field} type="number" step="any" min={k === 'qty' ? '0.001' : '0.01'} required value={l[k]} onChange={e => setLines(lines.map((x, j) => j === n ? { ...x, [k]: e.target.value } : x))} /></label>)}
    </div>)}
    <p className="text-lg font-bold">Bill total: {money(total)}</p>
    <input type="hidden" name="lines" value={JSON.stringify(lines.map(l => ({ ...l, qty: Number(l.qty), rate: Math.round(Number(l.rate) * 100) })))} />
  </div>
}

export default function Items({ data, today }: { data: LedgerData; today: string }) {
  const [editing, setEditing] = useState<Item | 'new'>()
  const [month, setMonth] = useState(today.slice(0, 7))
  const [error, setError] = useState('')
  const bought = (id: string, docs: Doc[]) => docs.flatMap(d => d.items ?? []).filter(l => l.item === id).reduce((s, l) => ({ qty: s.qty + l.qty, total: s.total + Math.round(l.qty * l.rate) }), { qty: 0, total: 0 })
  const monthly = data.docs.filter(d => d.date.startsWith(month))
  const rows = data.items.map(i => ({ i, ...bought(i.id, monthly) }))
  return <div className="grid gap-4">
    <section className={box}><h2 className="font-display text-2xl">Monthly purchases</h2>
      <label className={`${label} mt-3 max-w-56`}>Month<input className={field} type="month" value={month} onChange={e => setMonth(e.target.value)} /></label>
      <p className="mt-3 font-bold">Total: {money(rows.reduce((s, r) => s + r.total, 0))}</p>
      {rows.filter(r => r.qty).map(r => <p key={r.i.id} className="flex flex-wrap justify-between gap-2 border-t border-line py-2"><b>{r.i.name}</b><span>{+r.qty.toFixed(3)} {r.i.unit} · average {money(Math.round(r.total / r.qty))} · <b>{money(r.total)}</b></span></p>)}
      {!rows.some(r => r.qty) && <p className="text-muted">Nothing bought this month.</p>}
    </section>
    <section className={`${box} grid gap-2`}><h2 className="font-display text-2xl">Items</h2>
      {editing ? <ItemEditor key={editing === 'new' ? 'new' : editing.id} item={editing === 'new' ? undefined : editing} onDone={() => setEditing(undefined)} /> : <button className={`${primary} justify-self-start`} onClick={() => setEditing('new')}>Add item</button>}
      {error && <p role="alert" className="text-[#8b3429]">{error}</p>}
      {data.items.map(i => <div key={i.id} className="flex flex-wrap items-center gap-2 border-t border-line pt-2"><span className="flex-1"><b>{i.name}</b> · {money(i.rate)} per {i.unit}</span>
        <button className={secondary} onClick={() => setEditing(i)}>Edit</button>
        <button className={secondary} onClick={() => { if (error) setError(''); void send({ action: 'delete-item', id: i.id }).catch(e => setError(message(e))) }}>Delete</button></div>)}
    </section>
  </div>
}
