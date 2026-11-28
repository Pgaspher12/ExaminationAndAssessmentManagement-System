import React, { useEffect, useMemo, useState } from 'react'
import { api } from './api'
import { modules, fields } from './modules'
import {
  GraduationCap, LayoutDashboard, LogOut, Menu, X, Search, Plus, RefreshCw,
  Users, BookOpen, ClipboardList, FileText, ShieldCheck, AlertCircle, CheckCircle2,
  Pencil, Trash2, Eye, ChevronRight
} from 'lucide-react'

const roleLabels = {
  Administrator:'Administrator', 'Head Teacher':'Head Teacher',
  'Director of Studies':'Director of Studies', 'Subject Teacher':'Subject Teacher',
  'Class Teacher':'Class Teacher'
}
const icons = { students:Users, subjects:BookOpen, exams:ClipboardList, report_cards:FileText, users:ShieldCheck }

function Login({ onLogin }) {
  const [username,setUsername] = useState('')
  const [password,setPassword] = useState('')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true)
    try { await onLogin(username,password) } catch(err) { setError(err.message) } finally { setBusy(false) }
  }
  return <main className="login-shell">
    <section className="login-card">
      <div className="brand-mark"><GraduationCap size={30}/></div>
      <p className="eyebrow">SCHOOL MANAGEMENT PLATFORM</p>
      <h1>Examination &<br/>Assessment Management</h1>
      <p className="muted">Sign in with your school system account.</p>
      <form onSubmit={submit} className="form-stack">
        <label>Username<input value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username" required /></label>
        <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required /></label>
        {error && <div className="alert error"><AlertCircle size={17}/>{error}</div>}
        <button className="primary full" disabled={busy}>{busy?'Signing in…':'Sign in'}</button>
      </form>
      <p className="login-foot">Access is controlled by your assigned system role.</p>
    </section>
  </main>
}

function App() {
  const [user,setUser] = useState(null)
  const [loading,setLoading] = useState(true)
  const [active,setActive] = useState('dashboard')
  const [sidebar,setSidebar] = useState(false)
  const [notice,setNotice] = useState(null)

  useEffect(()=>{ api.me().then(r=>setUser(r.user)).catch(()=>{}).finally(()=>setLoading(false)) },[])
  async function login(username,password) { const r=await api.login(username,password); setUser(r.user); setActive('dashboard') }
  async function logout() { await api.logout(); setUser(null); setActive('dashboard') }

  const allowedModules = useMemo(()=>modules.map(group=>({...group,items:group.items.filter(([key])=>{
    if (!user) return false
    if (user.role==='Administrator') return true
    const access = {
      users:[], staff:[], students:['Director of Studies','Class Teacher'],
      classes:['Director of Studies'], subjects:['Director of Studies'], terms:['Director of Studies'],
      grading_scales:['Director of Studies'], exams:['Director of Studies'], exam_papers:['Director of Studies'],
      exam_timetable:['Director of Studies'], marks:['Director of Studies','Subject Teacher'],
      subject_results:['Director of Studies','Subject Teacher','Class Teacher','Head Teacher'],
      term_results:['Director of Studies','Class Teacher','Head Teacher'],
      report_cards:['Class Teacher','Head Teacher'], malpractice_cases:['Director of Studies','Subject Teacher','Head Teacher'],
      audit_log:['Head Teacher']
    }
    return (access[key]||[]).includes(user.role)
  })})).filter(g=>g.items.length),[user])

  if (loading) return <div className="loading-screen">Loading examination system…</div>
  if (!user) return <Login onLogin={login}/>
  const selected = allowedModules.flatMap(g=>g.items).find(([key])=>key===active)
  return <div className="app-shell">
    <aside className={`sidebar ${sidebar?'open':''}`}>
      <div className="side-brand"><div className="brand-mark small"><GraduationCap size={22}/></div><div><b>ExamTrack</b><small>Assessment system</small></div><button className="icon-btn mobile-close" onClick={()=>setSidebar(false)}><X/></button></div>
      <button className={`nav-item ${active==='dashboard'?'active':''}`} onClick={()=>{setActive('dashboard');setSidebar(false)}}><LayoutDashboard size={18}/>Dashboard</button>
      {allowedModules.map(group=><div className="nav-group" key={group.group}><p>{group.group}</p>{group.items.map(([key,label])=>{const Icon=icons[key]||ClipboardList;return <button key={key} className={`nav-item ${active===key?'active':''}`} onClick={()=>{setActive(key);setSidebar(false)}}><Icon size={17}/><span>{label}</span></button>})}</div>)}
      <div className="sidebar-bottom"><div className="user-mini"><div className="avatar">{user.full_name?.slice(0,1)?.toUpperCase()}</div><div><b>{user.full_name}</b><small>{roleLabels[user.role]||user.role}</small></div></div><button className="nav-item logout" onClick={logout}><LogOut size={17}/>Sign out</button></div>
    </aside>
    {sidebar && <div className="scrim" onClick={()=>setSidebar(false)} />}
    <main className="main-area">
      <header className="topbar"><button className="icon-btn mobile-menu" onClick={()=>setSidebar(true)}><Menu/></button><div><span className="crumb">School /</span> <b>{selected?.[1]||'Dashboard'}</b></div><div className="top-user"><span className="status-dot"/> System online <div className="avatar">{user.full_name?.slice(0,1)?.toUpperCase()}</div></div></header>
      <div className="page-content">
        {notice && <div className={`alert ${notice.type}`}><CheckCircle2 size={17}/>{notice.message}<button onClick={()=>setNotice(null)}>×</button></div>}
        {active==='dashboard' ? <Dashboard user={user} onOpen={setActive}/> :
          <ResourcePage key={active} resource={active} user={user} notify={setNotice}/>}
      </div>
    </main>
  </div>
}

function Dashboard({user,onOpen}) {
  const [data,setData]=useState(null),[error,setError]=useState('')
  useEffect(()=>{api.dashboard().then(setData).catch(e=>setError(e.message))},[])
  const cards = [
    ['Students','students','Total registered learners'],['Active Students','active_students','Currently enrolled'],
    ['Staff','staff','School personnel'],['Classes','classes','Configured classes'],
    ['Subjects','subjects','Available subjects'],['Examinations','exams','Exam sessions'],
    ['Exam Papers','exam_papers','Papers configured'],['Published Reports','published_reports','Report cards issued']
  ]
  return <div>
    <div className="welcome-row"><div><p className="eyebrow">OVERVIEW</p><h1>Good day, {user.full_name?.split(' ')[0]}</h1><p className="muted">Here is an overview of your school's examination records.</p></div><div className="date-chip">{new Date().toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</div></div>
    {error&&<div className="alert error">{error}</div>}
    <div className="stats-grid">{cards.map(([label,key,desc],i)=><div className="stat-card" key={key}><div className={`stat-icon tone-${i%4}`}>{i===0?<Users/>:i===4?<BookOpen/>:i===7?<FileText/>:<ClipboardList/>}</div><div><span>{label}</span><strong>{data?.counts?.[key]??'—'}</strong><small>{desc}</small></div></div>)}</div>
    <div className="dashboard-lower"><section className="panel quick-panel"><div className="panel-heading"><div><h2>Quick access</h2><p>Go directly to a common task</p></div></div><div className="quick-grid">{[['students','Manage students'],['exams','Examinations'],['marks','Enter marks'],['report_cards','Report cards']].map(([k,l])=><button key={k} onClick={()=>onOpen(k)}><span>{l}</span><ChevronRight size={17}/></button>)}</div></section>
    <section className="panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Latest recorded system actions</p></div></div>{data?.recent_activity?.length?<div className="activity-list">{data.recent_activity.map((a,i)=><div className="activity" key={i}><span className="activity-dot"/><div><b>{a.action} · {a.table_affected}</b><small>{a.details||`Record ${a.record_id||''}`} · {a.action_time}</small></div></div>)}</div>:<div className="empty-state">No recent activity recorded.</div>}</section></div>
  </div>
}

function ResourcePage({resource,user,notify}) {
  const [rows,setRows]=useState([]),[busy,setBusy]=useState(true),[error,setError]=useState('')
  const [search,setSearch]=useState(''),[modal,setModal]=useState(false),[editing,setEditing]=useState(null)
  const meta=modules.flatMap(g=>g.items).find(([k])=>k===resource)
  const config=fields[resource]||[]
  const readonly=resource==='audit_log'
  async function load(){setBusy(true);setError('');try{const r=await api.list(resource);setRows(r.data||[])}catch(e){setError(e.message)}finally{setBusy(false)}}
  useEffect(()=>{load()},[resource])
  const filtered=rows.filter(row=>Object.values(row).some(v=>String(v??'').toLowerCase().includes(search.toLowerCase())))
  const columns=rows.length?Object.keys(rows[0]):config.map(f=>f[0])
  async function save(payload){
    try{if(editing) await api.update(resource,editing[Object.keys(editing).find(k=>k.endsWith('_id'))],payload);else await api.create(resource,payload)
      setModal(false);setEditing(null);await load();notify({type:'success',message:'Record saved successfully.'})
    }catch(e){setError(e.message)}
  }
  async function remove(row){
    const pk=Object.keys(row).find(k=>k.endsWith('_id'))
    if(!window.confirm(`Delete this ${meta?.[1]||'record'}? This may be blocked if other records refer to it.`))return
    try{await api.remove(resource,row[pk]);await load();notify({type:'success',message:'Record deleted.'})}catch(e){setError(e.message)}
  }
  return <div>
    <div className="page-heading"><div><p className="eyebrow">{modules.find(g=>g.items.some(i=>i[0]===resource))?.group}</p><h1>{meta?.[1]||resource}</h1><p className="muted">{meta?.[2]}</p></div>{!readonly&&<button className="primary" onClick={()=>{setEditing(null);setModal(true)}}><Plus size={17}/> Add new</button>}</div>
    <section className="panel table-panel">
      <div className="table-toolbar"><div className="search-box"><Search size={17}/><input placeholder="Search records…" value={search} onChange={e=>setSearch(e.target.value)}/></div><button className="secondary" onClick={load}><RefreshCw size={16}/> Refresh</button><span className="record-count">{filtered.length} records</span></div>
      {error&&<div className="alert error">{error}</div>}
      {busy?<div className="empty-state">Loading records…</div>:filtered.length===0?<div className="empty-state">No records found. {search?'Try another search term.':'Add a record to get started.'}</div>:
      <div className="table-wrap"><table><thead><tr>{columns.map(c=><th key={c}>{c.replaceAll('_',' ')}</th>)}{!readonly&&<th>Actions</th>}</tr></thead><tbody>{filtered.map((row,i)=>{const pk=Object.keys(row).find(k=>k.endsWith('_id'));return <tr key={row[pk]??i}>{columns.map(c=><td key={c}>{String(row[c]??'—').length>70?`${String(row[c]).slice(0,70)}…`:String(row[c]??'—')}</td>)}{!readonly&&<td><div className="row-actions"><button title="Edit" onClick={()=>{setEditing(row);setModal(true)}}><Pencil size={15}/></button>{user.role==='Administrator'&&<button title="Delete" className="danger-text" onClick={()=>remove(row)}><Trash2 size={15}/></button>}</div></td>}</tr>})}</tbody></table></div>}
    </section>
    {modal&&<RecordModal resource={resource} config={config} initial={editing} onClose={()=>{setModal(false);setEditing(null)}} onSave={save}/>}
  </div>
}

function RecordModal({resource,config,initial,onClose,onSave}) {
  const [values,setValues]=useState(()=>Object.fromEntries(config.map(([key])=>[key,initial?.[key]??''])))
  const [saving,setSaving]=useState(false),[error,setError]=useState('')
  async function submit(e){e.preventDefault();setSaving(true);setError('');try{await onSave(values)}catch(err){setError(err.message)}finally{setSaving(false)}}
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="modal">
    <div className="modal-head"><div><p className="eyebrow">{initial?'UPDATE RECORD':'NEW RECORD'}</p><h2>{initial?'Edit':'Add'} {resource.replaceAll('_',' ')}</h2></div><button className="icon-btn" onClick={onClose}><X/></button></div>
    <form onSubmit={submit}><div className="form-grid">{config.map(([key,label,type='text',options])=><label className={type==='textarea'?'span-2':''} key={key}>{label}
      {type==='select'?<select value={values[key]??''} onChange={e=>setValues({...values,[key]:e.target.value})}><option value="">Select…</option>{options.map(o=>Array.isArray(o)?<option key={o[0]} value={o[0]}>{o[1]}</option>:<option key={o} value={o}>{o}</option>)}</select>:
      type==='textarea'?<textarea rows="3" value={values[key]??''} onChange={e=>setValues({...values,[key]:e.target.value})}/>:
      <input type={type} value={values[key]??''} onChange={e=>setValues({...values,[key]:e.target.value})} />}</label>)}</div>
      {resource==='users'&&<p className="field-note">For new users, enter a password in the password field; it is securely hashed by the PHP backend. Leave it blank when editing to keep the current password.</p>}
      {error&&<div className="alert error">{error}</div>}
      <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" disabled={saving}>{saving?'Saving…':'Save record'}</button></div>
    </form>
  </section></div>
}

export default App
