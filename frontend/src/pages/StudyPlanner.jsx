import { useState } from 'react'
import { CalendarDays, Plus, Trash2, CheckCircle2 } from 'lucide-react'

function localDate() {
  const d=new Date()
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function load() {
  try {const data=JSON.parse(localStorage.getItem('vericite-study-plan') || '[]');return Array.isArray(data) ? data : []}
  catch {return []}
}
export default function StudyPlanner() {
  const [tasks,setTasks]=useState(load)
  const [title,setTitle]=useState('')
  const [date,setDate]=useState(localDate)
  const [time,setTime]=useState('09:00')
  const [duration,setDuration]=useState('45')
  function save(next) {setTasks(next);try {localStorage.setItem('vericite-study-plan',JSON.stringify(next))} catch {}}
  function add(e) {
    e.preventDefault()
    if (!title.trim() || !date || !time) return
    save([...tasks,{id:crypto.randomUUID(),title:title.trim(),date,time,duration:+duration,done:false}]);setTitle('')
  }
  const finished=tasks.filter(t=>t.done).length
  const dates=[...new Set(tasks.map(t=>t.date))].sort()
  return <>
    <div className="page-intro"><div className="eyebrow"><span className="dot"/> PERSONAL PLANNING</div><h1>Study Planner</h1>
      <p>Schedule study sessions and track completed tasks.</p></div>
    <div className="planner-stats">{[['Sessions',tasks.length],['Completed',finished],['Minutes planned',tasks.reduce((n,t)=>n+t.duration,0)]].map(([label,value])=><div className="metric-card" key={label}>
      <span className="metric-icon purple"><CalendarDays size={20}/></span><div className="metric-content"><span>{label}</span><strong>{value}</strong></div></div>)}</div>
    <section className="panel"><div className="panel-heading"><div className="heading-icon"><Plus size={19}/></div><div><h2>Schedule a session</h2><p>Plan your own study time</p></div></div>
      <form className="planner-form" onSubmit={add}>
        <label>Task<input required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder="What will you study?"/></label>
        <label>Date<input type="date" required value={date} onChange={e=>setDate(e.target.value)}/></label>
        <label>Time<input type="time" required value={time} onChange={e=>setTime(e.target.value)}/></label>
        <label>Minutes<input type="number" min="1" max="1440" required value={duration} onChange={e=>setDuration(e.target.value)}/></label>
        <button className="primary"><Plus size={16}/> Add session</button>
      </form></section>
    <div className="planner-section"><div className="section-heading"><div><h2>Study schedule</h2><p>Saved in this browser</p></div></div>
      {dates.length ? dates.map(d=><section className="panel planner-block" key={d}><div className="section-heading"><h2>{d}</h2></div>
        {tasks.filter(t=>t.date===d).sort((a,b)=>a.time.localeCompare(b.time)).map(t=><div className="planner-row" key={t.id}>
          <button className={'task-check '+(t.done?'done':'')} aria-label={(t.done?'Mark incomplete ':'Complete ')+t.title}
            onClick={()=>save(tasks.map(x=>x.id===t.id ? {...x,done:!x.done} : x))}><CheckCircle2 size={19}/></button>
          <strong className={t.done?'completed':''}>{t.title}</strong><span>{t.time} · {t.duration} min</span>
          <button aria-label={'Remove '+t.title} onClick={()=>save(tasks.filter(x=>x.id!==t.id))}><Trash2 size={16}/></button></div>)}</section>)
      : <p className="muted">Add a session to create your schedule.</p>}
    </div>
  </>
}
