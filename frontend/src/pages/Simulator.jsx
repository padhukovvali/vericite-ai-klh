import { useState } from 'react'
import { Calculator, ArrowUpRight } from 'lucide-react'
import { api } from '../services/api'
export default function Simulator({ openEvidence }) {
  const [percent,setPercent] = useState('78')
  const [result,setResult] = useState(null)
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  async function calculate(e) {
    e.preventDefault();setBusy(true);setError('');setResult(null)
    try {setResult(await api('/simulate/attendance',{percent:Number(percent)}))}
    catch(e) {setError(e.message)} finally {setBusy(false)}
  }
  return <>
    <div className="page-intro"><div className="eyebrow"><span className="dot"/> ACADEMIC TOOLS</div><h1>What-If Simulator</h1>
      <p>Compare your attendance with the general examination threshold in the document.</p></div>
    <section className="panel narrow"><div className="panel-heading"><div className="heading-icon"><Calculator size={19}/></div>
      <div><h2>Attendance eligibility</h2><p>Uses a rule extracted from the cited passage</p></div></div>
      <form className="form-content" onSubmit={calculate}><label htmlFor="percent">Attendance percentage</label>
        <input id="percent" type="number" min="0" max="100" step="0.01" required value={percent} onChange={e=>setPercent(e.target.value)}/>
        <button className="primary" disabled={busy}>{busy ? 'Calculating…' : 'Calculate'}</button>
      </form>
      {error && <p className="error">{error}</p>}
      {result && <div className="result-box"><h3>{result.available ? (result.meets_general_threshold ? 'Meets general threshold' : 'Below general threshold') : 'Rule unavailable'}</h3>
        <p>{result.message}</p>{result.available && <><p>Extracted minimum · {result.minimum_percent}%</p><blockquote>{result.quote}</blockquote>
          <button className="citation" onClick={()=>openEvidence({...result.citation,text:result.quote})}>{result.citation.section_name} · PDF p. {result.citation.pdf_page}<ArrowUpRight size={14}/></button></>}</div>}
    </section>
  </>
}
