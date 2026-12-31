import { useState } from 'react'
import { categories, typeLabel, type Account, type Category } from './ledger-model'
import { field } from './sign-in'

const label = 'grid gap-1.5 font-bold'
const options = categories.filter(c => c !== 'General').map(c => <option key={c} value={c}>{typeLabel(c)}</option>)

export function AccountFields({ only }: { only?: Category }) {
  const [type, setType] = useState<Category>(only ?? 'Customer')
  return <>
    <label className={label} hidden={!!only}>Account type<select className={field} name="category" value={type} onChange={e => setType(e.target.value as Category)}>{options}</select></label>
    <label className={label}>{type === 'Bank' ? 'Bank name' : 'Account name'}<input className={field} name="name" maxLength={100} required /></label>
    {(type === 'Vendor' || type === 'Customer') && <>
      <label className={label}>Company name<input className={field} name="company" maxLength={100} /></label>
      <label className={label}>Email address<input className={field} name="email" type="email" maxLength={100} /></label>
    </>}
    {type === 'Expense' && <label className={label}>Expense head<input className={field} name="head" maxLength={100} placeholder="e.g. Utilities, Salaries, Rent" required /></label>}
    {type === 'Bank' && <label className={label}>Branch<input className={field} name="branch" maxLength={100} /></label>}
    {type !== 'Expense' && <>
      <label className={label}>City<input className={field} name="city" maxLength={60} /></label>
      <label className={label}>Phone number<input className={field} name="phone" type="tel" maxLength={30} /></label>
      <label className={label}>Address<textarea className={`${field} py-2.5`} name="address" maxLength={240} /></label>
    </>}
    <label className={label}>Opening balance (PKR)<input className={field} name="opening" inputMode="decimal" defaultValue="0.00" pattern="-?[0-9]{1,9}(\.[0-9]{1,2})?" /></label>
  </>
}

export function AccountPicker({ accounts, initial }: { accounts: Account[]; initial: string }) {
  const start = accounts.find(a => a.id === initial)
  const [type, setType] = useState<string>(start?.category ?? '')
  const list = accounts.filter(a => a.category === type)
  return <>
    <label className={label}>Type<select className={field} value={type} onChange={e => setType(e.target.value)} required><option value="" disabled>Select type</option>{options}</select></label>
    {type === 'Expense' && <label className={label}>Paid from<select className={field} name="from" defaultValue="" required><option value="" disabled>Select cash or bank</option>{accounts.filter(a => a.category === 'Cash' || a.category === 'Bank').map(a => <option key={a.id} value={a.id}>{a.category}: {a.name}</option>)}</select></label>}
    <label className={label}>Account<select key={type} className={field} name="account" defaultValue={start?.category === type ? initial : ''} disabled={!type} required><option value="" disabled>{type && !list.length ? 'No accounts of this type yet' : 'Select account'}</option>{list.map(a => <option key={a.id} value={a.id}>{a.name}{a.head ? ` (${a.head})` : a.branch ? ` (${a.branch})` : ''}</option>)}</select></label>
  </>
}
