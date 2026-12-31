// Demo data for the client presentation. It is built through the same rules as real entries.
type Send = (d: Record<string, unknown>) => Promise<void>
export async function seed(send: Send, id: (name: string) => string, day: (ago: number) => string) {
  const acc = (name: string, category: string, opening: number, more = {}) => send({ action: 'account', name, category, opening: String(opening), ...more })
  await acc('Cash in Hand', 'Cash', 150000)
  await acc('Meezan Bank', 'Bank', 800000, { branch: 'Saddar' }); await acc('HBL', 'Bank', 350000, { branch: 'Clifton' })
  for (const [n, c] of [['Karachi Flour Mills', 'Imran'], ['Sweet Sugar Traders', 'Bilal'], ['Pak Dairy', 'Sana']]) await acc(n, 'Vendor', 0, { company: c, city: 'Karachi', phone: '0300-0000000' })
  for (const n of ['Ali General Store', 'City Cafe', 'Green Mart']) await acc(n, 'Customer', 0, { city: 'Karachi' })
  for (const [n, h] of [['Electricity', 'Utilities'], ['Staff Salaries', 'Salaries'], ['Shop Rent', 'Rent']]) await acc(n, 'Expense', 0, { head: h })
  for (const [n, g, o] of [['Bakery Equipment', 'Non-current Asset', 900000], ['Accumulated Depreciation', 'Contra Asset', 90000], ['Bank Loan', 'Non-current Liability', 500000], ['Owner Capital', 'Equity', 1500000], ['Other Income', 'Income', 0], ['Depreciation Expense', 'Expense', 0]] as const) await acc(n, 'General', o, { group: g })
  const items = [['Flour', 'kg', 150], ['Sugar', 'kg', 165], ['Milk', 'litre', 210], ['Ghee', 'kg', 560]] as const
  for (const [name, unit, rate] of items) await send({ action: 'item', id: name, name, unit, rate: String(rate) })
  const line = (i: number, qty: number) => ({ item: items[i][0], name: items[i][0], unit: items[i][1], qty, rate: items[i][2] * 100 })
  const bill = (party: string, number: string, ago: number, lines: unknown[]) => send({ action: 'doc', party: id(party), number, date: day(ago), due: day(ago - 15), description: '', lines: JSON.stringify(lines) })
  await bill('Karachi Flour Mills', 'KFM-101', 35, [line(0, 600)]); await bill('Karachi Flour Mills', 'KFM-118', 6, [line(0, 500)])
  await bill('Sweet Sugar Traders', 'SST-55', 12, [line(1, 300)]); await bill('Pak Dairy', 'PD-09', 3, [line(2, 200), line(3, 50)])
  const invoice = (party: string, number: string, ago: number, amount: number) => send({ action: 'doc', party: id(party), number, date: day(ago), due: day(ago - 10), description: 'Bread, rusk and cakes', amount: String(amount) })
  await invoice('Ali General Store', 'INV-001', 20, 185000); await invoice('City Cafe', 'INV-002', 9, 142000); await invoice('Green Mart', 'INV-003', 2, 96000)
  const pay = (number: string, via: string, ago: number, amount: number, docId: (n: string) => string) => send({ action: 'pay', doc: docId(number), via: id(via), date: day(ago), amount: String(amount) })
  const spend = (name: string, ago: number, amount: number) => send({ action: 'entry', account: id(name), from: id('Meezan Bank'), direction: 'increase', date: day(ago), description: `${name} payment`, amount: String(amount) })
  await spend('Electricity', 8, 48000); await spend('Staff Salaries', 4, 165000); await spend('Shop Rent', 25, 90000)
  const jv = (ago: number, description: string, dr: string, cr: string, amount: number) => send({ action: 'journal', date: day(ago), description, journalLines: [{ account: id(dr), debit: amount }, { account: id(cr), credit: amount }] })
  await jv(5, 'Monthly depreciation', 'Depreciation Expense', 'Accumulated Depreciation', 7500)
  await jv(10, 'Scrap sold for cash', 'Cash in Hand', 'Other Income', 12000)
  await jv(7, 'Loan instalment paid', 'Bank Loan', 'HBL', 25000)
  return pay
}
