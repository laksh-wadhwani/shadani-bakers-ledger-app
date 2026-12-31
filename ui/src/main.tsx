import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Dashboard from './dashboard'
import SignIn from './sign-in'
import { load, subscribe, loadDemo } from './api'
import { ledgerToday } from './ledger-model'
import './styles.css'

function App() {
  const [state, setState] = useState(load)
  useEffect(() => subscribe(() => setState(load())), [])
  return state.signedIn ? <Dashboard data={state} today={ledgerToday()} /> : <SignIn />
}
void loadDemo().finally(() => createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>))
