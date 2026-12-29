import { money, prettyDate, type Account, type Doc, type Entry, type LedgerData } from './ledger-model'

const clean = (s: string) => s.replace(/\u00a0/g, ' ')
const paymentsFor = (data: LedgerData, d: Doc) => data.entries.filter(e => e.doc === d.id && e.account === d.party && e.via).sort((a, b) => a.date.localeCompare(b.date))
const paidOn = (data: LedgerData, d: Doc) => -paymentsFor(data, d).reduce((s, e) => s + e.amount, 0)
const mode = (data: LedgerData, e: Entry) => { const a = data.accounts.find(x => x.id === e.via); return a ? `${a.category}: ${a.name}` : '-' }

async function build(party: Account, data: LedgerData, docs: Doc[], title: string, file: string) {
  const [{ jsPDF }, { default: table }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const p = new jsPDF()
  const img = new Image(); img.src = '/logo.png'; await img.decode()
  p.addImage(img, 'PNG', 14, 8, 55, 35)
  p.setTextColor(147, 68, 63); p.setFont('helvetica', 'bold'); p.setFontSize(20); p.text(title, 196, 24, { align: 'right' })
  p.setDrawColor(244, 134, 50); p.setLineWidth(1.2); p.line(14, 46, 196, 46)
  p.setTextColor(59, 53, 54); p.setFontSize(10); p.text(party.category === 'Vendor' ? 'VENDOR' : 'BILL TO', 14, 54)
  p.setFontSize(14); p.text(party.name, 14, 61)
  p.setFont('helvetica', 'normal'); p.setFontSize(10)
  const contact: string[] = p.splitTextToSize([party.company, party.phone, party.email, party.city].filter(Boolean).join(' | '), 180)
  p.text(contact, 14, 67)
  let y = 69 + contact.length * 5
  const draw = (head: string[], body: string[][]) => {
    table(p, { startY: y, head: [head], body: body.map(r => r.map(clean)), headStyles: { fillColor: [147, 68, 63] }, styles: { fontSize: 9, cellPadding: 3 }, margin: { left: 14, right: 14 } })
    y = (p as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10
  }
  const noun = party.category === 'Vendor' ? 'Bill' : 'Invoice'
  draw([`${noun} No`, 'Date', 'Due date', 'Description', 'Amount', 'Paid', 'Remaining'],
    docs.map(d => [d.number, prettyDate(d.date), prettyDate(d.due), d.description, money(d.amount), money(paidOn(data, d)), money(d.amount - paidOn(data, d))]))
  const lines = docs.flatMap(d => (d.items ?? []).map(l => [d.number, l.name, `${l.qty} ${l.unit}`, money(l.rate), money(Math.round(l.qty * l.rate))]))
  if (lines.length) draw([`${noun} No`, 'Item', 'Quantity', 'Rate', 'Total'], lines)
  const payments = docs.flatMap(d => paymentsFor(data, d).map(e => [d.number, prettyDate(e.date), mode(data, e), money(-e.amount)]))
  draw([`${noun} No`, 'Payment date', 'Payment mode', 'Amount'], payments.length ? payments : [['-', '-', 'No payment yet', '-']])
  const total = docs.reduce((s, d) => s + d.amount, 0), paid = docs.reduce((s, d) => s + paidOn(data, d), 0)
  draw(['Total amount', 'Total paid', 'Total remaining'], [[money(total), money(paid), money(total - paid)]])
  p.save(`${file.replace(/[^\w-]/g, '_')}.pdf`)
}

export const printStatement = (party: Account, data: LedgerData) =>
  build(party, data, data.docs.filter(d => d.party === party.id), 'STATEMENT', `Statement-${party.name}`)
export const printDoc = (party: Account, doc: Doc, data: LedgerData, receipt?: boolean) =>
  build(party, data, [doc], receipt ? 'RECEIPT' : party.category === 'Vendor' ? 'BILL' : 'INVOICE', `${receipt ? 'Receipt' : party.category === 'Vendor' ? 'Bill' : 'Invoice'}-${doc.number}`)
