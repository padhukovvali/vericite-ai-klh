import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, LayoutDashboard, MessageSquareText, Calculator, Info, GraduationCap, ClipboardList, Menu, X, PanelLeft, CircleHelp, RefreshCw, Search, FileText, CalendarDays, Layers3, BarChart3 } from 'lucide-react'
import Chat from './pages/Chat'
import Overview from './pages/Overview'
import Simulator from './pages/Simulator'
import About from './pages/About'
import Sources from './pages/Sources'
import Explorer from './pages/Explorer'
import DegreePlanner from './pages/DegreePlanner'
import StudyPlanner from './pages/StudyPlanner'
import GradeLookup from './pages/GradeLookup'
import Evaluation from './pages/Evaluation'
import { api } from './services/api'
import './styles/app.css'

const workspace = [['Overview',LayoutDashboard],['Chat',MessageSquareText],['What-If Simulator',Calculator],['Rule Explorer',Search],['Degree Planner',Layers3],['Study Planner',CalendarDays],['Grade Lookup',BarChart3]]
const manage = [['Source Library',FileText],['Evaluation',ClipboardList],['About',Info]]
function readRecent() {
  try { const value=JSON.parse(sessionStorage.getItem('vericite-recent') || '[]');return Array.isArray(value) ? value.filter(q=>typeof q==='string').slice(0,8) : [] }
  catch { return [] }
}

function App() {
  const [page,setPage]=useState('Overview')
  const [initialEvidence,setInitialEvidence]=useState(null)
  const [draft,setDraft]=useState('')
  const [draftKey,setDraftKey]=useState(0)
  const [recent,setRecent]=useState(readRecent)
  const [health,setHealth]=useState(null)
  const [stats,setStats]=useState(null)
  const [info,setInfo]=useState({available:false,pages:0})
  const [error,setError]=useState('')
  const [menu,setMenu]=useState(false)
  const refresh=async()=>{try{
    const [h,d,s]=await Promise.all([api('/health'),api('/document/info'),api('/dashboard')])
    setHealth(h);setInfo(d);setStats(s);setError('')
  }catch(e){setError('Backend unavailable. Start the FastAPI server to connect.')}}
  useEffect(()=>{refresh()},[])
  useEffect(()=>{
    if (health?.index_ready) return
    const timer=setInterval(refresh,15000)
    return ()=>clearInterval(timer)
  },[health?.index_ready])
  function navigate(target) {setPage(target);setMenu(false);window.scrollTo({top:0})}
  function ask(q) {setDraft(q);setDraftKey(k=>k+1);setInitialEvidence(null);navigate('Chat')}
  function record(q) {
    setRecent(old=>{const next=[q,...old.filter(x=>x!==q)].slice(0,8)
      try {sessionStorage.setItem('vericite-recent',JSON.stringify(next))} catch {}
      return next})
  }
  const navItems = items => items.map(([name,Icon])=><button key={name} className={page===name ? 'selected' : ''}
    aria-current={page===name ? 'page' : undefined} onClick={()=>navigate(name)}><Icon size={19}/><span>{name}</span></button>)
  return <div className="dashboard-shell">
    {menu && <button className="menu-backdrop" aria-label="Close navigation" onClick={()=>setMenu(false)}/>}
    <aside className={'sidebar '+(menu?'is-open':'')}>
      <div className="sidebar-brand"><div className="brand-mark"><GraduationCap size={25}/></div><div><strong>VeriCite AI</strong><span>Academic platform</span></div>
        <button className="close-menu" aria-label="Close navigation" onClick={()=>setMenu(false)}><X size={19}/></button></div>
      <div className="sidebar-label">WORKSPACE</div><nav className="side-nav" aria-label="Workspace">{navItems(workspace)}</nav>
      <div className="sidebar-label manage-label">RESOURCES</div><nav className="side-nav" aria-label="Resources">{navItems(manage)}</nav>
      <div className="sidebar-bottom"><div className="source-indicator"><span className={'status-dot '+(health?.index_ready?'ready':'')}/>
        <div><strong>KLH Y25 Regulations</strong><small>{health?.index_ready ? 'Index ready' : health?.pdf_present ? 'Index pending' : 'Source setup required'}</small></div></div>
        <button className="sidebar-help" onClick={()=>navigate('Source Library')}><CircleHelp size={17}/> Source settings</button>
      </div>
    </aside>
    <div className="dashboard-main">
      <header className="dashboard-header"><div className="breadcrumb"><button className="menu-toggle" aria-label="Open navigation" onClick={()=>setMenu(true)}><Menu size={21}/></button>
        <PanelLeft className="desktop-icon" size={18}/><span>Workspace</span><i>/</i><strong>{page}</strong></div>
        <div className="header-actions"><span className="header-tag"><BookOpen size={15}/> KLH · Y25</span>
          <button className="refresh-button" aria-label="Refresh workspace status" onClick={refresh}><RefreshCw size={17}/></button></div>
      </header>
      <main className="dashboard-content">{error && <div className="error">{error}</div>}
        {stats?.source_warning && <div className="source-warning">{stats.source_warning} <button className="text-link" onClick={()=>navigate('Source Library')}>Manage source</button></div>}
        {page==='Overview' && <Overview health={health} info={info} stats={stats} recent={recent} ask={ask} navigate={navigate}/>}
        {page==='Chat' && <Chat key={draftKey} info={info} initialEvidence={initialEvidence} initialQuestion={draft} onAsk={record}/>}
        {page==='What-If Simulator' && <Simulator openEvidence={e=>{setInitialEvidence(e);setDraft('');setDraftKey(k=>k+1);navigate('Chat')}}/>}
        {page==='Degree Planner' && <DegreePlanner openRules={()=>{navigate('Rule Explorer')}}/>}
        {page==='Study Planner' && <StudyPlanner/>}
        {page==='Grade Lookup' && <GradeLookup openEvidence={e=>{setInitialEvidence(e);setDraft('');setDraftKey(k=>k+1);navigate('Chat')}}/>}
        {page==='Source Library' && <Sources health={health} info={info} refresh={refresh}/>}
        {page==='Rule Explorer' && <Explorer openEvidence={e=>{setInitialEvidence(e);setDraft('');setDraftKey(k=>k+1);navigate('Chat')}}/>}
        {page==='About' && <About navigate={navigate}/>}
        {page==='Evaluation' && <Evaluation/>}
      </main>
    </div>
  </div>
}
createRoot(document.getElementById('root')).render(<App/>)
