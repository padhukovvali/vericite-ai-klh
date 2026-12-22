import { useEffect, useState } from 'react'
import { api } from '../services/api'
export default function Evaluation() {
  const [data,setData]=useState(null),[error,setError]=useState(''),[starting,setStarting]=useState(false)
  const refresh=()=>api('/evaluation/results').then(setData).catch(e=>setError(e.message))
  useEffect(()=>{refresh()},[])
  useEffect(()=>{if(data?.run?.state !== 'running') return; const id=setInterval(refresh,4000);return ()=>clearInterval(id)},[data?.run?.state])
  async function run() {
    setStarting(true);setError('')
    try {await api('/evaluation/run',{});await refresh()} catch(e){setError(e.message)} finally{setStarting(false)}
  }
  return <>
    <div className="page-intro"><div className="eyebrow"><span className="dot"/> DEVELOPMENT</div><h1>Evaluation dashboard</h1>
      <p>Review actual benchmark results and their supporting passages.</p></div>
    <section className="panel narrow form-content"><button className="primary" onClick={run} disabled={starting || data?.run?.state==='running'}>
      {data?.run?.state==='running' ? 'Benchmark running…' : 'Run benchmark'}</button>
      {error && <p className="error">{error}</p>}{data?.run?.error && <p className="error">{data.run.error}</p>}
      <p>{data?.created_at ? 'Last completed: '+new Date(data.created_at).toLocaleString() : 'No completed runs yet.'}</p>
    </section>
    {data?.results?.map((r,i)=><section className="panel eval-row" key={i}><h3>{i+1}. {r.question}</h3>
      <p className="muted">{r.official ? 'Official' : 'Additional'} · {r.response.latency_ms} ms · {r.valid_citations}/{r.total_citations} valid citation references</p>
      <p>{r.response.answer}</p><p>Source matching · {r.response.evidence_status}</p>
      <details><summary>Retrieved passages ({r.response.passages.length})</summary>{r.response.passages.map(p=><div key={p.chunk_id}><strong>{p.section_name} · PDF p. {p.pdf_page}</strong><p>{p.text}</p></div>)}</details>
      <p className="muted">Grounding · {r.grounding?.matched_claims}/{r.grounding?.total_claims} source matches</p>
      <p className="muted">{r.retrieval_quality ? `Retrieval precision ${(r.retrieval_quality.precision*100).toFixed(1)}% · Recall ${(r.retrieval_quality.recall*100).toFixed(1)}%` : 'Retrieval relevance has not been manually labeled.'}</p>
      {r.out_of_scope_rejected !== null && <p>Out of scope rejection · {r.out_of_scope_rejected ? 'Rejected' : 'Answered'}</p>}
    </section>)}
  </>
}
