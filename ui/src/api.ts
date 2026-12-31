import { debitNormal, groupOf } from './accounting'
import { seed } from './seed'
// Temporary stand-in for your backend. Replace load() and send() with real API calls.
// Money is stored in paisa (integer), as in the original project.
import { dateKey, minorUnits, type Line, type LedgerData, type Category } from './ledger-model'

const KEY = 'shadani-demo-1'
type State = LedgerData & { signedIn: boolean }
const today = dateKey(new Date())
const sample: State = { signedIn: false, accounts: [], entries: [], docs: [], items: [] }
export function load(): State {
  try {
    const s: State = JSON.parse(localStorage.getItem(KEY) || '')
    s.items ??= []
    // Link the two halves of payments saved by the earlier version
    s.entries.forEach((e, i) => { const other = s.entries[i + 1]; if (e.via && !e.ref && other) e.ref = other.ref = e.id })
    return s
  } catch { return structuredClone(sample) }
}
let listener = () => {}
export const subscribe = (fn: () => void) => { listener = fn }

export async function send(data: Record<string, unknown>) {
  const s = load()
  const funds = (x: State, id: string) => x.accounts.find(a => a.id === id)!.opening + x.entries.filter(e => e.account === id).reduce((t, e) => t + e.amount, 0)
  const before = structuredClone(s)
  const text = (v: unknown) => String(v ?? '').trim()
  let items: Line[] | undefined
  if (data.lines !== undefined) {
    items = JSON.parse(text(data.lines)) as Line[]
    if (!items.length || items.some(l => !(l.qty > 0) || !(l.rate > 0))) throw new Error('Add at least one item with quantity and rate.')
    data.amount = (items.reduce((t, l) => t + Math.round(l.qty * l.rate), 0) / 100).toFixed(2)
    data.description = text(data.description) || items.map(l => l.name).join(', ')
  }
  if (data.action === 'item') {
    const name = text(data.name), rate = minorUnits(text(data.rate))
    if (!name || !rate || rate <= 0) throw new Error('Enter the item name and price.')
    if (s.items.some(i => i.id !== data.id && i.name.toLowerCase() === name.toLowerCase())) throw new Error('This item already exists.')
    const item = { id: text(data.id), name, unit: text(data.unit), rate }
    const n = s.items.findIndex(i => i.id === item.id)
    if (n < 0) s.items.push(item)
    else s.items[n] = item
  } else if (data.action === 'delete-item') {
    if (s.docs.some(d => d.items?.some(l => l.item === data.id))) throw new Error('This item is used in a bill, so it cannot be deleted.')
    s.items = s.items.filter(i => i.id !== data.id)
  } else if (data.action === 'sign-in') s.signedIn = true
  else if (data.action === 'sign-out') s.signedIn = false
  else if (data.action === 'account') s.accounts.push({ id: crypto.randomUUID(), name: text(data.name), category: text(data.category) as Category, opening: minorUnits(text(data.opening) || '0') ?? 0, archived: false, head: text(data.head), branch: text(data.branch), city: text(data.city), phone: text(data.phone), address: text(data.address), company: text(data.company), email: text(data.email), group: text(data.group) })
  else if (data.action === 'update-account') {
    const x = s.accounts.find(x => x.id === data.id)!, opening = minorUnits(text(data.opening))
    if (opening === null || opening === undefined || Number.isNaN(opening)) throw new Error('Enter a valid opening balance.')
    for (const k of ['name', 'company', 'email', 'phone', 'city', 'address', 'branch', 'head'] as const) if (k in data) x[k] = text(data[k])
    x.opening = opening
  } else if (data.action === 'delete-account') {
    if (s.entries.some(e => e.account === data.id || e.via === data.id) || s.docs.some(d => d.party === data.id)) throw new Error('This account has records. Delete its transactions, bills or invoices first, or archive it.')
    s.accounts = s.accounts.filter(x => x.id !== data.id)
  } else if (data.action === 'update-doc') {
    const d = s.docs.find(x => x.id === data.id)!, amount = minorUnits(text(data.amount)), number = text(data.number)
    const paid = -s.entries.filter(e => e.doc === d.id && e.via).reduce((t, e) => t + e.amount, 0)
    if (!amount || amount <= 0 || amount < paid) throw new Error('Amount cannot be less than what is already paid.')
    if (s.docs.some(o => o.id !== d.id && o.party === d.party && o.number === number)) throw new Error('This number is already used.')
    if (text(data.due) < text(data.date)) throw new Error('Due date cannot be before the date.')
    Object.assign(d, { items: items ?? d.items, number, amount, date: text(data.date), due: text(data.due), description: text(data.description) })
    s.entries.filter(e => e.doc === d.id && !e.ref && e.account === d.party).forEach(e => Object.assign(e, { date: d.date, amount, description: `${number}: ${d.description}` }))
  } else if (data.action === 'delete-doc') {
    s.docs = s.docs.filter(d => d.id !== data.id)
    s.entries = s.entries.filter(e => e.doc !== data.id)
  } else if (data.action === 'update-entry' || data.action === 'delete-entry') {
    const x = s.entries.find(e => e.id === data.id)!
    const group = s.entries.filter(e => e.id === x.id || (x.ref && e.ref === x.ref))
    if (data.action === 'delete-entry') s.entries = s.entries.filter(e => !group.includes(e))
    else {
      const amount = minorUnits(text(data.amount))
      if (!amount || amount <= 0) throw new Error('Enter a valid amount.')
      const d = s.docs.find(d => d.id === x.doc)
      if (d && amount > d.amount + s.entries.filter(e => e.doc === d.id && e.via && !group.includes(e)).reduce((t, e) => t + e.amount, 0)) throw new Error('Payment is more than the remaining amount.')
      group.forEach(e => Object.assign(e, { date: text(data.date), description: text(data.description), amount: Math.sign(e.amount) * amount }))
    }
  } else if (data.action === 'journal') {
    const lines = (data.journalLines as { account: string; debit?: unknown; credit?: unknown }[]).map(l => ({ account: l.account, debit: Math.round((Number(l.debit) || 0) * 100), credit: Math.round((Number(l.credit) || 0) * 100) }))
    const dr = lines.reduce((t, l) => t + l.debit, 0), cr = lines.reduce((t, l) => t + l.credit, 0)
    if (lines.length < 2 || !dr || dr !== cr || lines.some(l => !l.account || l.debit < 0 || l.credit < 0 || !(l.debit + l.credit))) throw new Error('Each line needs an account and amount, and debit must equal credit.')
    const id = `JV-${String(1 + Math.max(0, ...s.entries.map(e => Number(e.journal?.slice(3) ?? 0)))).padStart(3, '0')}`
    for (const l of lines) {
      const normal = debitNormal(groupOf(s.accounts.find(a => a.id === l.account)!))
      s.entries.push({ id: crypto.randomUUID(), account: l.account, date: text(data.date), description: text(data.description), amount: (l.debit - l.credit) * (normal ? 1 : -1), ref: id, journal: id })
    }
  } else if (data.action === 'delete-journal') {
    s.entries = s.entries.filter(e => e.journal !== data.id)
  } else if (data.action === 'doc') {
    const amount = minorUnits(text(data.amount)), number = text(data.number), party = text(data.party)
    if (!amount || amount <= 0) throw new Error('Enter a valid amount.')
    if (text(data.due) < text(data.date)) throw new Error('Due date cannot be before the bill or invoice date.')
    if (s.docs.some(d => d.party === party && d.number === number)) throw new Error('This number is already used.')
    const id = crypto.randomUUID(), date = text(data.date), description = text(data.description)
    s.docs.push({ id, party, number, date, due: text(data.due), description, amount, items })
    items?.forEach(l => s.items.forEach(i => { if (i.id === l.item) i.rate = l.rate }))
    s.entries.push({ id: crypto.randomUUID(), account: party, date, description: `${number}: ${description}`, amount, doc: id })
  } else if (data.action === 'pay') {
    const d = s.docs.find(x => x.id === data.doc), via = s.accounts.find(x => x.id === data.via), amount = minorUnits(text(data.amount))
    if (!d || !via) throw new Error('Select cash or bank.')
    const left = d.amount + s.entries.filter(e => e.doc === d.id && e.account === d.party && e.amount < 0).reduce((t, e) => t + e.amount, 0)
    if (!amount || amount <= 0 || amount > left) throw new Error('Amount must be above zero and not more than the remaining amount.')
    const party = s.accounts.find(x => x.id === d.party)!
    const vendor = party.category === 'Vendor', date = text(data.date)
    s.entries.push({ id: crypto.randomUUID(), account: party.id, date, description: `Payment for ${d.number} (${via.name})`, amount: -amount, doc: d.id, via: via.id, ref: `${d.id}-${s.entries.length}` })
    s.entries.push({ id: crypto.randomUUID(), account: via.id, date, description: `${vendor ? 'Paid to' : 'Received from'} ${party.name}, ${d.number}`, amount: vendor ? -amount : amount, doc: d.id, ref: s.entries[s.entries.length - 1].ref })
  } else if (data.action === 'entry') {
    const amount = minorUnits(text(data.amount)) ?? 0
    s.entries.push({ id: crypto.randomUUID(), account: text(data.account), date: text(data.date), description: text(data.description), amount: data.direction === 'increase' ? amount : -amount })
    const from = s.accounts.find(x => x.id === data.from), main = s.entries[s.entries.length - 1]
    if (from) {
      main.ref = main.id
      s.entries.push({ ...main, id: crypto.randomUUID(), account: from.id, amount: -main.amount })
    }
  } else s.accounts.forEach(a => { if (a.id === data.account) a.archived = data.action === 'archive' })
  // Cash and bank can never go below zero
  for (const a of s.accounts.filter(a => a.category === 'Cash' || a.category === 'Bank')) {
    const had = before.accounts.some(o => o.id === a.id) ? funds(before, a.id) : 0
    if (funds(s, a.id) < 0 && funds(s, a.id) < had) throw new Error(`Not enough balance in ${a.name}. Available: PKR ${(had / 100).toLocaleString('en-PK')}`)
  }
  localStorage.setItem(KEY, JSON.stringify(s))
  listener()
}

export async function loadDemo() {
  if (localStorage.getItem(KEY)) return
  const day = (ago: number) => dateKey(new Date(Date.now() - ago * 86400_000))
  const pay = await seed(send, name => load().accounts.find(a => a.name === name)!.id, day)
  const doc = (n: string) => load().docs.find(d => d.number === n)!.id
  await pay('KFM-101', 'Meezan Bank', 18, 90000, doc)
  await pay('SST-55', 'Cash in Hand', 5, 20000, doc)
  await pay('INV-001', 'Meezan Bank', 11, 185000, doc)
  await pay('INV-002', 'Cash in Hand', 1, 50000, doc)
}
