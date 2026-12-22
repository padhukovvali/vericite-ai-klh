import { BookOpen, FileText, Layers3, ListTree, MessageSquareText, Calculator, ArrowUpRight, BarChart3, CircleCheck, GraduationCap, Clock3, Sparkles } from 'lucide-react'

const topics = [
  {name:'Attendance', detail:'Eligibility and attendance rules', icon:CircleCheck, color:'green', question:'What are the attendance requirements for semester exams?'},
  {name:'Grading', detail:'Grades and evaluation rules', icon:BarChart3, color:'amber', question:'How does absolute grading work?'},
  {name:'Credits', detail:'Registration and degree credits', icon:Layers3, color:'blue', question:'What is the maximum credit load per semester?'},
  {name:'Degree rules', detail:'Honors, minors and branches', icon:GraduationCap, color:'purple', question:'What are the requirements for a Minor degree?'}
]

export default function Overview({ health, info, stats, recent, ask, navigate }) {
  const sections = stats?.sections || []
  const max = Math.max(1,...sections.map(s=>s.passages))
  const metrics = [
    {label:'Document pages', value:info.available ? info.pages : '—', icon:FileText, color:'blue', note:info.available ? 'Original PDF' : 'Source needed'},
    {label:'Indexed passages', value:stats?.indexed ? stats.passages : '—', icon:Layers3, color:'purple', note:stats?.indexed ? 'Ready for retrieval' : 'Index not built'},
    {label:'Source sections', value:stats?.indexed ? sections.length : '—', icon:ListTree, color:'green', note:'From the regulations'},
    {label:'Assistant status', value:health?.index_ready ? 'Ready' : 'Setup', icon:Sparkles, color:'amber', note:health?.index_ready ? 'Connected to source' : 'Review source settings'}
  ]
  return <>
    <div className="overview-intro">
      <div><div className="kicker">ACADEMIC WORKSPACE</div><h1>Academic overview</h1>
        <p>Your starting point for KLH Y25 academic regulations.</p></div>
      <button className="primary" onClick={()=>navigate('Chat')}><MessageSquareText size={17}/> Open assistant</button>
    </div>
    <div className="metric-grid">{metrics.map(({label,value,icon:Icon,color,note})=><section className="metric-card" key={label}>
      <div className={'metric-icon '+color}><Icon size={22}/></div><div className="metric-content"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>
    </section>)}</div>
    <div className="overview-grid">
      <section className="panel coverage"><div className="section-heading"><div><h2>Regulation coverage</h2><p>Indexed passages by source section</p></div><div className="heading-icon"><BarChart3 size={19}/></div></div>
        {sections.length ? <div className="bars">{sections.slice(0,6).map((s,i)=><button className="bar-row" key={s.name} onClick={()=>ask('Explain the rules in '+s.name)}>
          <span>{s.name}</span><div className="bar-track"><i style={{width:(s.passages/max*100)+'%',background:['#3869dc','#597fe7','#7594eb','#8c80df','#619fcf','#6caeab'][i]}}/></div><b>{s.passages}</b>
        </button>)}</div> : <div className="coverage-empty"><div className="chart-art"><i/><i/><i/><i/><i/></div>
          <strong>Coverage will appear here</strong><p>Add the original PDF and build its index to view section counts.</p>
          <button className="text-link" onClick={()=>navigate('Source Library')}>Manage source <ArrowUpRight size={14}/></button></div>}
      </section>
      <section className="panel actions-panel"><div className="section-heading"><div><h2>Workspace tools</h2><p>Go directly to a tool</p></div></div>
        <div className="action-list">
          {[[MessageSquareText,'Academic assistant','Ask a question with citations','Chat','blue'],[Calculator,'What-If Simulator','Compare attendance to a rule','What-If Simulator','purple'],[FileText,'Source management','View document and index status','Source Library','green']].map(([Icon,title,desc,target,color])=>
            <button className="action-row" key={title} onClick={()=>navigate(target)}><span className={'metric-icon '+color}><Icon size={19}/></span>
              <span><strong>{title}</strong><small>{desc}</small></span><ArrowUpRight size={16}/></button>)}
        </div>
      </section>
    </div>
    <section className="topic-section"><div className="section-heading"><div><h2>Explore academic topics</h2><p>Choose a topic to prepare a question</p></div></div>
      <div className="topic-grid">{topics.map(({name,detail,icon:Icon,color,question})=><button className="topic-card" key={name} onClick={()=>ask(question)}>
        <span className={'metric-icon '+color}><Icon size={21}/></span><ArrowUpRight className="topic-arrow" size={16}/><strong>{name}</strong><small>{detail}</small>
      </button>)}</div>
    </section>
    <section className="panel recent-panel"><div className="section-heading"><div><h2>Recent questions</h2><p>Questions asked in this browser session</p></div><Clock3 size={19}/></div>
      {recent.length ? <div className="recent-list">{recent.map(q=><button key={q} onClick={()=>ask(q)}><MessageSquareText size={16}/><span>{q}</span><ArrowUpRight size={15}/></button>)}</div>
        : <p className="recent-empty">Your recent questions will appear after you ask the assistant.</p>}
    </section>
  </>
}
