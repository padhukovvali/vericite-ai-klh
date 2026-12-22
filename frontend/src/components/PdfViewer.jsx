import { useEffect, useState, useRef } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import { ChevronLeft, ChevronRight, FileText, Minus, Plus, BookOpen } from 'lucide-react'
import { api } from '../services/api'
pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()

export default function PdfViewer({ info, selection }) {
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [width, setWidth] = useState(360)
  const [error, setError] = useState('')
  const host = useRef(null)
  useEffect(() => {
    if (selection) { setPage(selection.pdf_page); setError('') }
  }, [selection])
  useEffect(() => {
    if (!host.current) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(200, entry.contentRect.width - 32)))
    observer.observe(host.current)
    return () => observer.disconnect()
  }, [info.available])
  const move = n => { setPage(Math.max(1, Math.min(info.pages, n))); setError('') }
  return <section className="panel pdf-panel">
    <div className="panel-heading"><div className="heading-icon"><BookOpen size={19}/></div><div><h2>Evidence viewer</h2><p>Original regulations document</p></div></div>
    <div className="pdf-toolbar">
      <div className="tool-group">
        <button aria-label="Previous page" disabled={!info.available || page <= 1} onClick={() => move(page-1)}><ChevronLeft size={16}/></button>
        <span>{info.available ? page : '–'} / {info.pages || '–'}</span>
        <button aria-label="Next page" disabled={!info.available || page >= info.pages} onClick={() => move(page+1)}><ChevronRight size={16}/></button>
      </div>
      <div className="tool-group">
        <button aria-label="Zoom out" disabled={!info.available || zoom <= .75} onClick={() => setZoom(z => Math.max(.75,z-.25))}><Minus size={15}/></button>
        <span>{Math.round(zoom*100)}%</span>
        <button aria-label="Zoom in" disabled={!info.available || zoom >= 2} onClick={() => setZoom(z => Math.min(2,z+.25))}><Plus size={15}/></button>
      </div>
    </div>
    <div className="pdf-canvas" ref={host}>
      {info.available ? <Document file="/api/document/file" loading={<p>Loading document…</p>} onLoadError={e => setError(e.message)}>
        <div className="page-wrap">
          <Page pageNumber={page} width={width*zoom} renderTextLayer={false} renderAnnotationLayer={false}
            onRenderError={e => setError(e.message)}/>
          {selection?.boxes?.filter(b => b.page === page).map((b,i) =>
            <div key={i} className="highlight" style={{left: b.x0*100+'%', top:b.y0*100+'%', width:(b.x1-b.x0)*100+'%', height:(b.y1-b.y0)*100+'%'}}/>)}
        </div>
      </Document> : <div className="empty-pdf"><div className="document-art"><FileText size={46} strokeWidth={1.3}/></div>
        <h3>Document not loaded</h3><p>Add the original KLH regulations PDF to enable page viewing and citations.</p></div>}
      {error && <p className="error">{error}</p>}
    </div>
    {selection && <div className="selected-evidence"><strong>{selection.section_name} · PDF page {selection.pdf_page}</strong><p>{selection.text}</p></div>}
    <div className="file-footer"><FileText size={15}/><span>{info.name || 'Problem 1 KLH_Document.pdf'}</span></div>
  </section>
}
