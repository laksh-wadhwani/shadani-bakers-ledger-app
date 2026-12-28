// Temporary stand-in for your backend. Replace load() and send() with real API calls.
// Money is stored in paisa (integer), as in the original project.
import { dateKey, minorUnits, type LedgerData, type Category } from './ledger-model'

const KEY = 'shadani-ui'
type State = LedgerData & { signedIn: boolean }
const today = dateKey(new Date())
const sample: State = {
  signedIn: false,
  accounts: [
    { id: 'a1', name: 'Ali General Store', category: 'Customer', opening: 1500000, archived: false },
    { id: 'a2', name: 'Karachi Flour Mills', category: 'Vendor', opening: 4200000, archived: false },
    { id: 'a3', name: 'Main Bank Account', category: 'Bank', opening: 25000000, archived: false },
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
  else if (data.action === 'account') s.accounts.push({ id: crypto.randomUUID(), name: text(data.name), category: text(data.category) as Category, opening: minorUnits(text(data.opening) || '0') ?? 0, archived: false })
  else if (data.action === 'entry') {
    const amount = minorUnits(text(data.amount)) ?? 0
    s.entries.push({ id: crypto.randomUUID(), account: text(data.account), date: text(data.date), description: text(data.description), amount: data.direction === 'increase' ? amount : -amount })
  } else s.accounts.forEach(a => { if (a.id === data.account) a.archived = data.action === 'archive' })
  localStorage.setItem(KEY, JSON.stringify(s))
  listener()
}
