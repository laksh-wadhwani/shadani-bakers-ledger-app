import { useState, type FormEvent } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { Dialog } from './dashboard'
import { field, primary } from './sign-in'
import { send } from './api'
import type { Account, Doc, Entry } from './ledger-model'

type Props = { noEdit?: boolean } & ({ kind: 'account'; item: Account } | { kind: 'doc'; item: Doc } | { kind: 'entry'; item: Entry })
const icon = 'grid size-10 place-items-center rounded-lg border border-line bg-white text-muted'

export function Actions({ kind, item, noEdit }: Props) {
  const [mode, setMode] = useState<'edit' | 'delete'>()
  const [error, setError] = useState('')
  const v = item as unknown as Record<string, string | number>
  const fields: [string, string, string?][] = kind === 'account'
    ? [['name', 'Name'], ...(['Vendor', 'Customer'].includes(String(v.category)) ? [['company', 'Company'], ['email', 'Email', 'email'], ['phone', 'Phone'], ['city', 'City'], ['address', 'Address']] as [string, string, string?][] : v.category === 'Bank' ? [['branch', 'Branch']] as [string, string][] : v.category === 'Expense' ? [['head', 'Expense head']] as [string, string][] : []), ['opening', 'Opening balance']]
    : kind === 'doc' ? [['number', 'Number'], ['date', 'Date', 'date'], ['due', 'Due date', 'date'], ['description', 'Description'], ['amount', 'Amount']]
    : [['date', 'Date', 'date'], ['description', 'Description'], ['amount', 'Amount']]
  const value = (k: string) => k === 'amount' || k === 'opening' ? ((kind === 'entry' ? Math.abs(Number(v[k])) : Number(v[k])) / 100).toFixed(2) : String(v[k] ?? '')
  const close = () => { setMode(undefined); setError('') }
  async function run(data: Record<string, unknown>) {
    try { await send({ ...data, action: `${mode === 'edit' ? 'update' : 'delete'}-${kind}`, id: item.id }); close() }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not save.') }
  }
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); void run(Object.fromEntries(new FormData(e.currentTarget))) }
  return <span className="inline-flex gap-1">
    <button type="button" hidden={noEdit} className={noEdit ? 'hidden' : icon} aria-label="Edit" onClick={() => setMode('edit')}><Pencil size={16}/></button>
    <button type="button" className={icon} aria-label="Delete" onClick={() => setMode('delete')}><Trash2 size={16}/></button>
    {mode && <Dialog title={mode === 'edit' ? 'Edit' : 'Delete'} onClose={close}>
      <form className="grid gap-4 text-left text-sm" onSubmit={submit}>
        {mode === 'edit' ? fields.map(([k, label, type]) => <label key={k} className="grid gap-1.5 font-bold">{label}<input className={field} name={k} type={type ?? 'text'} defaultValue={value(k)} required={['name', 'number', 'date', 'due', 'amount', 'head'].includes(k)}/></label>)
          : <p>{kind === 'doc' ? 'This also deletes all payments made against it.' : 'This cannot be undone.'}</p>}
        {error && <p role="alert" className="text-[#8b3429]">{error}</p>}
        <button className={primary}>{mode === 'edit' ? 'Save changes' : 'Yes, delete'}</button>
      </form>
    </Dialog>}
  </span>
}
