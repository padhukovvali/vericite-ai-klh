import { useState, useRef, useEffect } from 'react'
import { Send, Sparkles, Trash2, Copy, Check, ShieldCheck, BookOpen, ArrowUpRight, LoaderCircle } from 'lucide-react'
import { api } from '../services/api'
import PdfViewer from '../components/PdfViewer'

const suggestions = [
  'What is the minimum attendance for semester exams?',
  'How does absolute grading work?',
  'What is the maximum semester credit load?',
  'Who is eligible for a branch change?'
]

function Answer({ result, onEvidence }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(result.answer); setCopied(true); setTimeout(() => setCopied(false), 1800) }
    catch { setCopied(false) }
  }
  return <div className="answer-card">
    <div className="answer-label"><Sparkles size={16}/> {result.generation_mode === 'source_excerpts' ? 'Retrieved source excerpts' : 'VeriCite AI'}</div>
    {result.generation_mode === 'source_excerpts' && <p className="muted">Local retrieval mode. Review these passages for relevance and exceptions.</p>}
    {result.parts.map((part,i) => <div className="answer-part" key={i}>
      {result.parts.length > 1 && <h4>{part.question}</h4>}
      {part.claims.length ? part.claims.map((claim,j) => <div key={j} className="claim">
        <p>{claim.text}</p>
        {claim.citations.map(ref => <button className="citation" key={ref.chunk_id}
          onClick={() => onEvidence(result.passages.find(p => p.chunk_id === ref.chunk_id))}>
          <BookOpen size={13}/>{ref.section_name} · PDF p. {ref.pdf_page}<ArrowUpRight size={13}/>
        </button>)}
      </div>) : <p>The requested information is not available in the provided KLH academic regulations document.</p>}
    </div>)}
    <div className="answer-meta"><span><ShieldCheck size={15}/> {result.evidence_status === 'verified' ? 'Source text matched' : 'Some evidence insufficient'}</span>
      <button onClick={copy}>{copied ? <Check size={15}/> : <Copy size={15}/>} {copied ? 'Copied' : 'Copy'}</button></div>
    <details className="evidence-details"><summary>Evidence details</summary>
      <p>{result.passages.length} retrieved passages</p><p>{result.retrieval_method}</p>
      <p>Sections: {[...new Set(result.passages.map(p => p.section_name))].join(', ') || 'None'}</p>
      <p>Verification: verbatim source matching and citation metadata validation.</p>
    </details>
  </div>
}

export default function Chat({ info, initialEvidence, initialQuestion = "", onAsk }) {
  const [messages, setMessages] = useState([])
  const [question, setQuestion] = useState(initialQuestion)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [selection, setSelection] = useState(initialEvidence)
  const end = useRef(null)
  useEffect(() => { if (messages.length) end.current?.scrollIntoView({behavior:'smooth',block:'nearest'}) }, [messages,busy])
  const send = async text => {
    const q = text.trim()
    if (!q || busy) return
    onAsk?.(q); setQuestion(''); setError(''); setBusy(true); setMessages(m => [...m,{role:'user',text:q}])
    try { const result = await api('/chat',{question:q}); setMessages(m => [...m,{role:'assistant',result}]) }
    catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  return <>
    <div className="page-intro"><div className="eyebrow"><span className="dot"/> ACADEMIC INTELLIGENCE</div>
      <h1>Academic Rules Assistant</h1><p>Explore your regulations with answers grounded in the original document.</p></div>
    <div className="workspace">
      <section className="panel chat-panel">
        <div className="panel-heading"><div className="heading-icon"><Sparkles size={19}/></div><div><h2>Conversation</h2><p>Ask about academic regulations</p></div>
          <button className="icon-action clear" aria-label="Clear conversation" disabled={busy || !messages.length}
            onClick={() => {setMessages([]);setError('');setSelection(null)}}><Trash2 size={17}/></button></div>
        <div className="conversation">
          {!messages.length && <div className="welcome"><div className="welcome-icon"><Sparkles size={25}/></div>
            <h3>Start with a question</h3><p>Ask about attendance, grading, credits, or other academic rules.</p>
            <div className="suggestions">{suggestions.map(s => <button key={s} onClick={() => send(s)}>{s}<ArrowUpRight size={16}/></button>)}</div>
          </div>}
          {messages.map((m,i) => m.role === 'user' ? <div className="user-bubble" key={i}>{m.text}</div> :
            <Answer key={i} result={m.result} onEvidence={setSelection}/>)}
          {busy && <div className="loading"><LoaderCircle className="spin" size={17}/> Retrieving evidence…</div>}
          {error && <p className="error" role="alert">{error}</p>}<div ref={end}/>
        </div>
        <form className="composer" onSubmit={e => {e.preventDefault();send(question)}}>
          <textarea value={question} maxLength={4000} onChange={e => setQuestion(e.target.value)}
            onKeyDown={e => {if (e.key === 'Enter' && !e.shiftKey) {e.preventDefault();send(question)}}}
            placeholder="Ask an academic rules question…" aria-label="Your question"/>
          <div className="composer-bottom"><span>Enter to send · Shift + Enter for new line</span>
            <button className="primary" disabled={!question.trim() || busy}><Send size={16}/> Send</button></div>
        </form>
      </section>
      <PdfViewer info={info} selection={selection}/>
    </div>
  </>
}
