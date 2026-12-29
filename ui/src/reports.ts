import type { Account, Entry, LedgerData } from './ledger-model'
import { ledgerToday, money } from './ledger-model'

type Report = { data: LedgerData; accounts: Account[]; entries: Entry[]; running: Map<string, number>; start: string; end: string }

async function logo() {
  const image = new Image()
  image.src = '/logo.png'
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = 645
  canvas.height = 412
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not render logo')
  ctx.drawImage(image, 0, 0, 645, 412)
  return canvas.toDataURL('image/png')
}

export async function downloadReport(format: 'pdf' | 'xlsx', report: Report) {
  const { data, accounts, entries, running, start, end } = report
  const accountMap = new Map(accounts.map(a => [a.id, a]))
  const opening = new Map(accounts.map(a => [a.id, a.opening]))
  const closing = new Map(opening)
  for (const entry of data.entries) {
    if (!accountMap.has(entry.account)) continue
    if (start && entry.date < start) opening.set(entry.account, (opening.get(entry.account) ?? 0) + entry.amount)
    if (!end || entry.date <= end) closing.set(entry.account, (closing.get(entry.account) ?? 0) + entry.amount)
  }
  const period = `${start || 'Beginning'} to ${end || 'Latest entry'}`
  const name = `shadani-bakers-ledger-${ledgerToday()}`
  const mark = await logo()
  const summaryHeader = ['Account', 'Type', 'Status', 'Opening (PKR)', 'Closing (PKR)']
  const entryHeader = ['Date', 'Account', 'Description', 'Change (PKR)', 'Balance (PKR)']
  if (format === 'xlsx') {
    const { Workbook } = await import('exceljs')
    const workbook = new Workbook()
    workbook.creator = 'Shadani Bakers'
    const image = workbook.addImage({ base64: mark, extension: 'png' })
    function sheet(title: string, header: string[], widths: number[]) {
      const ws = workbook.addWorksheet(title, { views: [{ state: 'frozen', ySplit: 5 }] })
      ws.columns = widths.map(width => ({ width }))
      ws.addImage(image, { tl: { col: 0.12, row: 0.15 }, ext: { width: 66, height: 42 } })
      ws.getRow(1).height = 20
      ws.getRow(2).height = 20
      ws.mergeCells('B1:E1')
      ws.mergeCells('B2:E2')
      ws.getCell('B1').value = `Shadani Bakers · ${title}`
      ws.getCell('B1').font = { size: 17, bold: true, color: { argb: 'FF6e2f2b' } }
      ws.getCell('B2').value = period
      ws.addRow([])
      ws.addRow([])
      const top = ws.getRow(5)
      top.values = header
      top.height = 23
      top.eachCell(cell => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF6e2f2b' } }
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
        cell.alignment = { vertical: 'middle' }
      })
      ws.getColumn(4).numFmt = '#,##0.00;[Red]-#,##0.00'
      ws.getColumn(5).numFmt = '#,##0.00;[Red]-#,##0.00'
      return ws
    }
    const summary = sheet('Account balances', summaryHeader, [26, 25, 16, 20, 20])
    const tx = sheet('Transactions', entryHeader, [18, 26, 52, 20, 20])
    for (const a of accounts) summary.addRow([a.name, a.category, a.archived ? 'Archived' : 'Active', (opening.get(a.id) ?? 0) / 100, (closing.get(a.id) ?? 0) / 100])
    for (const e of entries) tx.addRow([e.date, accountMap.get(e.account)?.name ?? 'Unknown account', e.description, e.amount / 100, (running.get(e.id) ?? 0) / 100])
    const buffer = await workbook.xlsx.writeBuffer()
    const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${name}.xlsx`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 30_000)
    return
  }
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  pdf.setProperties({ title: 'Shadani Bakers · Ledger statement', author: 'Shadani Bakers' })
  let y = 0
  function page(newPage: boolean) {
    if (newPage) pdf.addPage()
    pdf.addImage(mark, 'PNG', 15, 10, 28, 18, 'shadani')
    pdf.setTextColor('#6e2f2b').setFont('helvetica', 'bold').setFontSize(18).text('Shadani Bakers', 48, 19)
    pdf.setFont('helvetica', 'normal').setFontSize(10).text(`Ledger statement | ${period}`, 48, 25)
    y = 39
  }
  function table(title: string, headings: string[], widths: number[], rows: string[][]) {
    function heading() {
      pdf.setTextColor('#6e2f2b').setFontSize(13).setFont('helvetica', 'bold').text(title, 15, y)
      y += 4
      pdf.setFillColor('#6e2f2b').rect(15, y, 267, 8, 'F')
      pdf.setTextColor('#ffffff').setFontSize(9)
      let x = 17
      headings.forEach((label, index) => { pdf.text(label, x, y + 5.4); x += widths[index] })
      y += 8
    }
    if (y > 165) page(true)
    heading()
    if (!rows.length) { pdf.setTextColor('#6d6264').setFont('helvetica', 'normal').text('No records', 17, y + 6); y += 12 }
    rows.forEach((row, index) => {
      pdf.setFont('helvetica', 'normal').setFontSize(9)
      const cells: string[][] = row.map((value, i) => pdf.splitTextToSize(value.replace(/\s+/g, ' '), widths[i] - 4))
      const height = 4 + 4 * Math.max(...cells.map(cell => cell.length))
      if (y + height > 190) { page(true); heading() }
      pdf.setFont('helvetica', 'normal').setFontSize(9)
      if (index % 2 === 0) pdf.setFillColor('#fbf5f0').rect(15, y, 267, height, 'F')
      pdf.setTextColor('#6e2f2b')
      let x = 17
      cells.forEach((cell, i) => { pdf.text(cell, x, y + 5); x += widths[i] })
      y += height
    })
    y += 11
  }
  page(false)
  table('Account balances', summaryHeader, [90, 38, 39, 50, 50], accounts.map(a => [a.name, a.category, a.archived ? 'Archived' : 'Active', money(opening.get(a.id) ?? 0), money(closing.get(a.id) ?? 0)]))
  table('Transactions', entryHeader, [30, 58, 89, 45, 45], entries.map(e => [e.date, accountMap.get(e.account)?.name ?? 'Unknown account', e.description, money(e.amount), money(running.get(e.id) ?? 0)]))
  for (let i = 1; i <= pdf.getNumberOfPages(); i++) {
    pdf.setPage(i).setTextColor('#6d6264').setFont('helvetica', 'normal').setFontSize(8).text(`Shadani Bakers  |  Page ${i} of ${pdf.getNumberOfPages()}`, 15, 200)
  }
  pdf.save(`${name}.pdf`)
}
