import { useRef, useState } from 'react'
import { FileText, Upload, Database, CheckCircle2, CircleAlert } from 'lucide-react'
import { api } from '../services/api'

export default function Sources({ health, info, refresh }) {
  const input=useRef(null)
  const replacing=useRef(false)
  const [busy,setBusy]=useState('')
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  async function upload(e) {
    const file=e.target.files?.[0]
    if (!file) return
    setError('');setMessage('');setBusy('upload')
    try {
      if (!file.name.toLowerCase().endsWith('.pdf')) throw new Error('Choose the original PDF file.')
      const response=await fetch('/api/document/upload'+(replacing.current?'?replace=true':''),{method:'POST',headers:{'Content-Type':'application/pdf'},body:file})
      const result=await response.json()
      if (!response.ok) throw new Error(result.detail || 'Upload failed.')
      setMessage('Original PDF added. Build the index to enable retrieval.')
      await refresh()
    } catch(e) {setError(e.message)} finally {setBusy('');e.target.value='';replacing.current=false}
  }
  async function ingest() {
    setBusy('index');setMessage('');setError('')
    try {const r=await api('/ingest',{});setMessage('Index built with '+r.chunks+' passages.');await refresh()}
    catch(e){setError(e.message)} finally{setBusy('')}
  }
  return <>
    <div className="page-intro"><div className="eyebrow"><span className="dot"/> SOURCE MANAGEMENT</div><h1>Source library</h1>
      <p>Manage the original regulations document and its retrieval index.</p></div>
    <div className="source-layout">
      <section className="panel"><div className="panel-heading"><div className="heading-icon"><FileText size={19}/></div><div><h2>Original regulations</h2><p>Single authorized knowledge source</p></div></div>
        <div className="form-content"><div className="status-line">{health?.pdf_present ? <CheckCircle2 size={18}/> : <CircleAlert size={18}/>}
          {health?.pdf_present ? 'PDF available' : 'PDF required'}</div>
          <p><strong>Problem 1 KLH_Document.pdf</strong></p><p>{info?.available ? info.pages+' PDF pages' : 'Select the original KLH regulations PDF from your computer.'}</p>
          <input ref={input} type="file" accept=".pdf,application/pdf" hidden onChange={upload}/>
          <button className="primary" disabled={!!busy || health?.pdf_present} onClick={()=>{replacing.current=false;input.current?.click()}}><Upload size={16}/>{busy==='upload' ? 'Uploading…' : 'Select original PDF'}</button>
          {health?.pdf_present && <button className="text-link" disabled={!!busy} onClick={()=>{
            if (window.confirm('Replace the current PDF? A backup will be kept and the index must be rebuilt.')) {
              replacing.current=true;input.current?.click()
            }
          }}>Replace PDF</button>}
          {health?.pdf_present && <a className="text-link" href="/api/document/file" target="_blank" rel="noreferrer">Open original PDF</a>}
        </div></section>
      <section className="panel"><div className="panel-heading"><div className="heading-icon"><Database size={19}/></div><div><h2>Retrieval index</h2><p>Extract and index the source</p></div></div>
        <div className="form-content"><div className="status-line">{health?.index_ready ? <CheckCircle2 size={18}/> : <CircleAlert size={18}/>}
          {health?.index_ready ? 'Index ready' : 'Index not ready'}</div>
          <p>Build the index after adding the PDF. The first run may download document and retrieval models.</p>
          <button className="primary" disabled={!!busy || !health?.pdf_present} onClick={ingest}><Database size={16}/>{busy==='index' ? 'Building index…' : health?.index_ready ? 'Rebuild index' : 'Build index'}</button>
        </div></section>
    </div>
    {message && <p className="notice" role="status">{message}</p>}{error && <p className="error" role="alert">{error}</p>}
  </>
}
