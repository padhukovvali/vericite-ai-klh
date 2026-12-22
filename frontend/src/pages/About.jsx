import { BookOpen, MessageSquareText, Calculator, Search, ClipboardList } from 'lucide-react'
export default function About({navigate}) {
  return <>
    <div className="page-intro"><div className="eyebrow"><span className="dot"/> VERICITE AI</div><h1>About the platform</h1>
      <p>Evidence based academic guidance for KL University’s Y25 B.Tech AI and Data Science regulations.</p></div>
    <section className="panel"><div className="panel-heading"><div className="heading-icon"><BookOpen size={19}/></div><div><h2>How to use VeriCite</h2><p>Academic workspace guide</p></div></div>
      <div className="guide-list">
        {[[BookOpen,'Source Library','Add the original PDF and build its index.'],[Search,'Rule Explorer','Search source passages and inspect pages.'],
          [MessageSquareText,'Chat','Ask questions and follow citations.'],[Calculator,'What-If Simulator','Compare attendance with a source rule.'],
          [ClipboardList,'Evaluation','Run the official benchmark and inspect results.']].map(([Icon,title,desc])=><button className="action-row" key={title} onClick={()=>navigate(title)}>
          <span className="metric-icon blue"><Icon size={19}/></span><span><strong>{title}</strong><small>{desc}</small></span><span>Open</span></button>)}
      </div>
    </section>
  </>
}
