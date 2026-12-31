export const categories = ['Customer', 'Vendor', 'Cash', 'Bank', 'Other', 'Expense', 'General'] as const
export const typeLabel = (c: string) => c === 'Vendor' ? 'Vendor / Supplier' : c
export type Category = typeof categories[number]
export type Account = { id: string; name: string; category: Category; opening: number; archived: boolean; head?: string; branch?: string; city?: string; phone?: string; address?: string; company?: string; email?: string; group?: string }
export type Doc = { id: string; party: string; number: string; date: string; due: string; description: string; amount: number; items?: Line[] }
export type Item = { id: string; name: string; unit: string; rate: number }
export type Line = { item: string; name: string; unit: string; qty: number; rate: number }
export type Entry = { id: string; account: string; date: string; description: string; amount: number; doc?: string; via?: string; ref?: string; journal?: string }
export type LedgerData = { items: Item[]; docs: Doc[]; accounts: Account[]; entries: Entry[] }

export function minorUnits(value: string) {
  if (!/^-?\d{1,9}(\.\d{1,2})?$/.test(value)) return null
  const [whole, decimal = ''] = value.replace(/^-/, '').split('.')
  return (value.startsWith('-') ? -1 : 1) * (Number(whole) * 100 + Number(decimal.padEnd(2, '0')))
}

export function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value
}

export function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function ledgerToday() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const part = (type: string) => parts.find(p => p.type === type)?.value
  return `${part('year')}-${part('month')}-${part('day')}`
}

export const money = (cents: number) => new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', currencyDisplay: 'code' }).format(cents / 100)
export const prettyDate = (date: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))

export function balances({ accounts, entries }: LedgerData) {
  const totals = new Map(accounts.map(account => [account.id, account.opening]))
  const running = new Map<string, number>()
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date))
  for (const entry of sorted) {
    const next = (totals.get(entry.account) ?? 0) + entry.amount
    totals.set(entry.account, next)
    running.set(entry.id, next)
  }
  return { totals, running, newest: sorted.reverse() }
}
