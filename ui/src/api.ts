// Temporary stand-in for your backend. Replace load() and send() with real API calls.
// Money is stored in paisa (integer), as in the original project.
import { dateKey, minorUnits, type LedgerData, type Category } from './ledger-model'

const KEY = 'shadani-ui-3'
type State = LedgerData & { signedIn: boolean }
const today = dateKey(new Date())
const sample: State = {
  signedIn: false,
  docs: [],
  accounts: [
    { id: 'c1', name: 'Cash in Hand', category: 'Cash', opening: 5000000, archived: false },
    { id: 'a1', name: 'Ali General Store', category: 'Customer', opening: 1500000, archived: false },
    { id: 'a2', name: 'Karachi Flour Mills', category: 'Vendor', opening: 4200000, archived: false },
    { id: 'a3', name: 'Main Bank Account', category: 'Bank', opening: 25000000, archived: false, branch: 'Saddar' },
    { id: 'a4', name: 'Second Bank Account', category: 'Bank', opening: 7500000, archived: false, branch: 'Clifton' },
    { id: 'a5', name: 'Electricity', category: 'Expense', opening: 0, archived: false, head: 'Utilities' },
  ],
  entries: [
    { id: 'e1', account: 'a1', date: today, description: 'Bread and rusk supply', amount: 450000 },
    { id: 'e2', account: 'a2', date: today, description: 'Flour payment', amount: -1000000 },
  ],
}
export function load(): State {
  try { return JSON.parse(localStorage.getItem(KEY) || '') } catch { return structuredClone(sample) }
}
let listener = () => {}
export const subscribe = (fn: () => void) => { listener = fn }

export async function send(data: Record<string, unknown>) {
  const s = load()
  const text = (v: unknown) => String(v ?? '').trim()
  if (data.action === 'sign-in') s.signedIn = true
  else if (data.action === 'sign-out') s.signedIn = false
  else if (data.action === 'account') s.accounts.push({ id: crypto.randomUUID(), name: text(data.name), category: text(data.category) as Category, opening: minorUnits(text(data.opening) || '0') ?? 0, archived: false, head: text(data.head), branch: text(data.branch), city: text(data.city), phone: text(data.phone), address: text(data.address), company: text(data.company), email: text(data.email) })
  else if (data.action === 'doc') {
    const amount = minorUnits(text(data.amount)), number = text(data.number), party = text(data.party)
    if (!amount || amount <= 0) throw new Error('Enter a valid amount.')
    if (text(data.due) < text(data.date)) throw new Error('Due date cannot be before the bill or invoice date.')
    if (s.docs.some(d => d.party === party && d.number === number)) throw new Error('This number is already used.')
    const id = crypto.randomUUID(), date = text(data.date), description = text(data.description)
    s.docs.push({ id, party, number, date, due: text(data.due), description, amount })
    s.entries.push({ id: crypto.randomUUID(), account: party, date, description: `${number}: ${description}`, amount, doc: id })
  } else if (data.action === 'pay') {
    const d = s.docs.find(x => x.id === data.doc), via = s.accounts.find(x => x.id === data.via), amount = minorUnits(text(data.amount))
    if (!d || !via) throw new Error('Select cash or bank.')
    const left = d.amount + s.entries.filter(e => e.doc === d.id && e.account === d.party && e.amount < 0).reduce((t, e) => t + e.amount, 0)
    if (!amount || amount <= 0 || amount > left) throw new Error('Amount must be above zero and not more than the remaining amount.')
    const party = s.accounts.find(x => x.id === d.party)!
    const vendor = party.category === 'Vendor', date = text(data.date)
    s.entries.push({ id: crypto.randomUUID(), account: party.id, date, description: `Payment for ${d.number} (${via.name})`, amount: -amount, doc: d.id, via: via.id })
    s.entries.push({ id: crypto.randomUUID(), account: via.id, date, description: `${vendor ? 'Paid to' : 'Received from'} ${party.name}, ${d.number}`, amount: vendor ? -amount : amount, doc: d.id })
  } else if (data.action === 'entry') {
    const amount = minorUnits(text(data.amount)) ?? 0
    s.entries.push({ id: crypto.randomUUID(), account: text(data.account), date: text(data.date), description: text(data.description), amount: data.direction === 'increase' ? amount : -amount })
  } else s.accounts.forEach(a => { if (a.id === data.account) a.archived = data.action === 'archive' })
  localStorage.setItem(KEY, JSON.stringify(s))
  listener()
}
