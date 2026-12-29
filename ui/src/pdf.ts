import { money, prettyDate, type Account, type Doc, type Entry } from './ledger-model'

const clean = (s: string) => s.replace(/\u00a0/g, ' ')
export async function printDoc(party: Account, doc: Doc, payment?: { entry: Entry; via: string; remaining: number }) {
  const { jsPDF } = await import('jspdf')
  const p = new jsPDF()
  p.setFillColor(24, 56, 44); p.rect(0, 0, 210, 32, 'F')
  p.setTextColor(237, 201, 135); p.setFontSize(22); p.text('Shadani Bakers', 14, 20)
  p.setTextColor(26, 52, 41); p.setFontSize(16); p.text(payment ? 'Payment Receipt' : 'Invoice', 14, 46)
  p.setFontSize(11)
  const rows = [
    ['Invoice No', doc.number], ['Invoice date', prettyDate(doc.date)], ['Due date', prettyDate(doc.due)],
    ['Customer', party.name], ['Company', party.company || '-'], ['Phone', party.phone || '-'], ['City', party.city || '-'],
    ['Description', doc.description], ['Invoice amount', money(doc.amount)],
    ...(payment ? [['Payment date', prettyDate(payment.entry.date)], ['Received in', payment.via], ['Amount received', money(-payment.entry.amount)], ['Remaining', money(payment.remaining)]] : []),
  ]
  let y = 58
  for (const [k, v] of rows) {
    const lines: string[] = p.splitTextToSize(clean(v), 130)
    p.setFont('helvetica', 'bold'); p.text(k, 14, y)
    p.setFont('helvetica', 'normal'); p.text(lines, 64, y)
    y += 4 + lines.length * 5
  }
  p.text('Signature: ____________________', 14, y + 24)
  p.save(`${payment ? 'Receipt' : 'Invoice'}-${doc.number.replace(/[^\w-]/g, '_')}.pdf`)
}
