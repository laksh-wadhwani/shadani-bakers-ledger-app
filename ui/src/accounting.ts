import { type Account, type LedgerData } from './ledger-model'

export const groups = ['Current Asset', 'Non-current Asset', 'Contra Asset', 'Current Liability', 'Non-current Liability', 'Equity', 'Income', 'Expense'] as const
export const groupOf = (a: Account): string => a.group || ({ Vendor: 'Current Liability', Expense: 'Expense' } as Record<string, string>)[a.category] || 'Current Asset'
export const debitNormal = (g: string) => g === 'Current Asset' || g === 'Non-current Asset' || g === 'Expense'

export type GL = { name: string; group: string; debit: number } // debit balance; negative means credit

// Turns every record into double entry, so the statements always balance
export function ledger(data: LedgerData, from = '', to = '9999') {
  const map = new Map<string, GL>()
  const post = (key: string, name: string, group: string, debit: number) => {
    const row = map.get(key) ?? { name, group, debit: 0 }
    row.debit += debit; map.set(key, row)
  }
  const openingEquity = (d: number) => post('open', 'Opening Balance Equity', 'Equity', d)
  for (const a of data.accounts) {
    const g = groupOf(a), d = debitNormal(g) ? a.opening : -a.opening
    post(a.id, a.name, g, from ? 0 : d)
    if (!from) openingEquity(-d)
  }
  for (const e of data.entries) {
    if (e.date > to || (from && e.date < from)) continue
    const a = data.accounts.find(x => x.id === e.account)!
    const d = debitNormal(groupOf(a)) ? e.amount : -e.amount
    post(a.id, a.name, groupOf(a), d)
    if (e.ref) continue // already has its other side
    if (e.doc && a.category === 'Vendor') post('buy', 'Purchases', 'Expense', -d)
    else if (e.doc) post('sales', 'Sales', 'Income', -d)
    else post('single', 'Unclassified (single entries)', 'Equity', -d)
  }
  return [...map.values()].filter(r => r.debit)
}
