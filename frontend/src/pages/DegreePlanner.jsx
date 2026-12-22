import { useState } from 'react'
import { GraduationCap, Plus, Trash2, BookOpen } from 'lucide-react'

function load() {
  try {const data=JSON.parse(localStorage.getItem('vericite-degree-plan') || '[]');return Array.isArray(data) ? data : []}
  catch {return []}
}
export default function DegreePlanner({openRules}) {
  const [courses,setCourses]=useState(load)
  const [name,setName]=useState('')
  const [credits,setCredits]=useState('3')
  const [semester,setSemester]=useState('1')
  const [status,setStatus]=useState('Planned')
  function save(next) {setCourses(next);try {localStorage.setItem('vericite-degree-plan',JSON.stringify(next))} catch {}}
  function add(e) {
    e.preventDefault()
    if (!name.trim() || !Number.isFinite(+credits) || +credits<=0) return
    save([...courses,{id:crypto.randomUUID(),name:name.trim(),credits:+credits,semester:+semester,status}]);setName('')
  }
  const completed=courses.filter(c=>c.status==='Completed').reduce((n,c)=>n+c.credits,0)
  const total=courses.reduce((n,c)=>n+c.credits,0)
  const semesters=[...new Set(courses.map(c=>c.semester))].sort((a,b)=>a-b)
  return <>
    <div className="page-intro"><div className="eyebrow"><span className="dot"/> PERSONAL PLANNING</div><h1>Degree Planner</h1>
      <p>Track your courses and compare your planned and completed credits.</p></div>
    <div className="planner-stats">{[['Courses',courses.length],['Completed credits',completed],['Planned credits',total-completed]].map(([label,value])=><div className="metric-card" key={label}>
      <span className="metric-icon blue"><GraduationCap size={20}/></span><div className="metric-content"><span>{label}</span><strong>{value}</strong></div></div>)}</div>
    <section className="panel"><div className="panel-heading"><div className="heading-icon"><Plus size={19}/></div><div><h2>Add a course</h2><p>Enter details from your own course list</p></div></div>
      <form className="planner-form" onSubmit={add}>
        <label>Course name<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="Course name"/></label>
        <label>Credits<input type="number" min="0.5" max="100" step="0.5" required value={credits} onChange={e=>setCredits(e.target.value)}/></label>
        <label>Semester<input type="number" min="1" max="20" required value={semester} onChange={e=>setSemester(e.target.value)}/></label>
        <label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option>Planned</option><option>Completed</option></select></label>
        <button className="primary"><Plus size={16}/> Add course</button>
      </form></section>
    <div className="planner-section"><div className="section-heading"><div><h2>Semester plan</h2><p>Saved in this browser</p></div>
      <button className="text-link" onClick={openRules}><BookOpen size={15}/> View credit rules</button></div>
      {semesters.length ? semesters.map(n=><section className="panel planner-block" key={n}><div className="section-heading"><h2>Semester {n}</h2>
        <span>{courses.filter(c=>c.semester===n).reduce((a,c)=>a+c.credits,0)} credits</span></div>
        {courses.filter(c=>c.semester===n).map(c=><div className="planner-row" key={c.id}><strong>{c.name}</strong><span>{c.credits} credits</span>
          <select aria-label={'Status of '+c.name} value={c.status} onChange={e=>save(courses.map(x=>x.id===c.id ? {...x,status:e.target.value} : x))}><option>Planned</option><option>Completed</option></select>
          <button aria-label={'Remove '+c.name} onClick={()=>save(courses.filter(x=>x.id!==c.id))}><Trash2 size={16}/></button></div>)}</section>)
      : <p className="muted">Add a course to start your semester plan.</p>}
    </div>
  </>
}
