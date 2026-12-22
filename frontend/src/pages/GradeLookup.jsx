import { useState } from 'react'
import { BarChart3, ArrowUpRight } from 'lucide-react'
import { api } from '../services/api'
export default function GradeLookup({openEvidence}) {
  const [percent,setPercent]=useState('72')
  const [result,setResult]=useState(null)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  async function lookup(e) {
    e.preventDefault();setBusy(true);setError('');setResult(null)
    try {setResult(await api('/simulate/grade',{percent:Number(percent)}))}
    catch(e){setError(e.message)} finally{setBusy(false)}
  }
  return <>
    <div className="page-intro"><div className="eyebrow"><span className="dot"/> ACADEMIC TOOLS</div><h1>Grade Lookup</h1>
      <p>Find the absolute grade and grade point in the indexed regulations table.</p></div>
    <section className="panel narrow"><div className="panel-heading"><div className="heading-icon"><BarChart3 size={19}/></div>
      <div><h2>Absolute grading</h2><p>Uses the source table when its range is unambiguous</p></div></div>
      <form className="form-content" onSubmit={lookup}><label htmlFor="grade-percent">Marks percentage</label>
        <input id="grade-percent" type="number" min="0" max="100" step="0.01" required value={percent} onChange={e=>setPercent(e.target.value)}/>
        <button className="primary" disabled={busy}>{busy?'Looking up…':'Find grade'}</button></form>
      {error && <p className="error">{error}</p>}
      {result && <div className="result-box"><h3>{result.available ? 'Grade '+result.grade+' · '+result.grade_point+' points' : 'Grade unavailable'}</h3>
        <p>{result.available ? 'Source range · '+result.band : result.message}</p>
        {result.available && <button className="citation" onClick={()=>openEvidence({...result.citation,text:result.text})}>
          {result.citation.section_name} · PDF p. {result.citation.pdf_page}<ArrowUpRight size={14}/></button>}</div>}
    </section>
  </>
}
