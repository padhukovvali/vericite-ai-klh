import { useState } from 'react'
import { Search, BookOpen, ArrowUpRight } from 'lucide-react'
import { api } from '../services/api'

const topics=['Attendance','Grading','Credits','Degree requirements']
export default function Explorer({openEvidence}) {
  const [question,setQuestion]=useState('')
  const [passages,setPassages]=useState(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function search(q) {
    if (q.trim().length<2) return
    setQuestion(q);setBusy(true);setError('');setPassages(null)
    try {const r=await api('/rules/search',{question:q});setPassages(r.passages)}
    catch(e){setError(e.message)} finally{setBusy(false)}
  }
  return <>
    <div className="page-intro"><div className="eyebrow"><span className="dot"/> SOURCE RESEARCH</div><h1>Rule Explorer</h1>
      <p>Find passages in the regulations and open their original PDF pages.</p></div>
    <section className="panel"><div className="panel-heading"><div className="heading-icon"><Search size={19}/></div><div><h2>Search regulations</h2><p>Search the indexed source</p></div></div>
      <form className="form-content" onSubmit={e=>{e.preventDefault();search(question)}}>
        <label htmlFor="rule-search">Rule or topic</label><input id="rule-search" className="wide-input" value={question} maxLength={1000} onChange={e=>setQuestion(e.target.value)} placeholder="Enter a topic or rule"/>
        <button className="primary" disabled={busy || question.trim().length<2}><Search size={16}/>{busy ? 'Searching…' : 'Search'}</button>
        <div className="topic-chips">{topics.map(t=><button type="button" key={t} disabled={busy} onClick={()=>search(t)}>{t}</button>)}</div>
      </form></section>
    {error && <p className="error" role="alert">{error}</p>}
    {passages && <section className="panel search-results"><div className="section-heading"><h2>Retrieved passages</h2><span>{passages.length} results</span></div>
      {passages.length ? passages.map(p=><article className="passage-row" key={p.chunk_id}><strong>{p.section_name}</strong><p>{p.text}</p>
        <button className="citation" onClick={()=>openEvidence(p)}><BookOpen size={14}/> PDF page {p.pdf_page}<ArrowUpRight size={14}/></button></article>)
        : <p className="recent-empty">No passages passed the retrieval cutoff.</p>}</section>}
  </>
}
