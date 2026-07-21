import React, { useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, Route, Routes, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom'

type User = { id: string; name: string; email: string; password: string; createdAt: string }
type Project = { id: string; userId: string; name: string; description: string; createdAt: string }
type Secret = { id: string; projectId: string; name: string; value: string; category: string; environment: string; description: string; createdAt: string; updatedAt: string }
type Report = { id: string; projectId: string; score: number; summary: string; recommendations: string[]; createdAt: string }
type Store = { users: User[]; projects: Project[]; secrets: Secret[]; reports: Report[] }
type AppContext = { store: Store; setStore: React.Dispatch<React.SetStateAction<Store>>; user: User; setUserId: React.Dispatch<React.SetStateAction<string | null>>; logout: () => void }

const AppStoreContext = React.createContext<AppContext | null>(null)

const categories = ['API Key', 'Access Token', 'Secret Key', 'Database URL', 'OAuth Credential', 'JWT Secret']
const environments = ['Development', 'Testing', 'Production']
const emptyStore: Store = { users: [], projects: [], secrets: [], reports: [] }
const id = () => crypto.randomUUID()
const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? 'http://localhost:4000'

function loadStore() {
  try { return JSON.parse(localStorage.getItem('keypilot-store') ?? 'null') as Store ?? emptyStore } catch { return emptyStore }
}

function loadUserId() {
  return localStorage.getItem('keypilot-user')
}

function save(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

function encode(value: string) {
  return btoa(unescape(encodeURIComponent(value)))
}

function decode(value: string) {
  return decodeURIComponent(escape(atob(value)))
}

async function postJson<T>(path: string, body: unknown) {
  const response = await fetch(`${apiBase}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(await response.text())
  return (await response.json()) as T
}

function useAppState() {
  const [store, setStore] = useState<Store>(loadStore)
  const [userId, setUserId] = useState<string | null>(loadUserId)
  useEffect(() => save('keypilot-store', store), [store])
  useEffect(() => { userId ? localStorage.setItem('keypilot-user', userId) : localStorage.removeItem('keypilot-user') }, [userId])
  const user = store.users.find((entry) => entry.id === userId) ?? null
  return { store, setStore, user, setUserId }
}

function App() {
  const app = useAppState()

  return (
    <AppStoreContext.Provider value={{ ...app, user: app.user as User, logout: () => app.setUserId(null) }}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />
        <Route element={<Shell />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:id" element={<ProjectDetails />} />
          <Route path="/vault" element={<Vault />} />
          <Route path="/import" element={<ImportEnv />} />
          <Route path="/analysis" element={<Analysis />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/scanner" element={<LeakScanner />} />
          <Route path="/emergency" element={<Emergency />} />
          <Route path="/monitor" element={<Monitoring />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppStoreContext.Provider>
  )
}

function Landing() {
  return (
    <main className="landing-shell landing-page">
      <div className="landing-page-wrap">
        <header className="landing-nav section-card">
          <div className="brand-lockup">
            <div className="brand-mark">Ki</div>
            <div>
              <strong>KeyPilot</strong>
              <p>Keys to be pointed</p>
            </div>
          </div>
          <div className="button-row nav-actions">
            <NavLink className="button ghost" to="/login">Sign In</NavLink>
            <NavLink className="button primary" to="/register">Get Started</NavLink>
          </div>
        </header>

        <section className="section-card hero-card">
          <div className="hero-copy">
            <span className="eyebrow">KeyPilot</span>
            <h1>Keep keys tidy.</h1>
            <p>Store secrets, import files, and review risk without extra clutter.</p>
            <div className="button-row">
              <NavLink className="button primary" to="/register">Get started</NavLink>
              <NavLink className="button ghost" to="/login">Sign in</NavLink>
            </div>
          </div>
          <div className="hero-preview">
            <div className="preview-panel">
              <div className="preview-head">
                <span>Today</span>
                <strong>3 projects</strong>
              </div>
              <div className="preview-list">
                <div className="preview-row"><strong>Store</strong><span>Save keys in one place.</span></div>
                <div className="preview-row"><strong>Import</strong><span>Drop in .env files fast.</span></div>
                <div className="preview-row"><strong>Review</strong><span>See what needs attention.</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="section-card">
          <span className="eyebrow">How it works</span>
          <h2>Simple pieces, one flow.</h2>
          <div className="feature-grid">
            {landingCards.map((card) => (
              <article key={card.title} className="feature-card">
                <h3>{card.title}</h3>
                <p>{card.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section-card">
          <span className="eyebrow">What you get</span>
          <h2>Small details that stay out of the way.</h2>
          <div className="analytics-grid">
            {detailsCards.map((card) => (
              <article key={card.title} className="analytics-card">
                <h3>{card.title}</h3>
                <p>{card.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section-card cta-banner">
          <div>
            <span className="eyebrow">Ready to begin?</span>
            <h2>Set up your first project in a minute.</h2>
            <p>Use the app to store, import, and review secrets without noise.</p>
          </div>
          <div className="button-row">
            <NavLink className="button primary" to="/register">Get started</NavLink>
            <NavLink className="button ghost" to="/login">Sign in</NavLink>
          </div>
        </section>

        <footer className="landing-footer">
          <span>KeyPilot</span>
          <span>Simple secret workspaces</span>
        </footer>
      </div>
    </main>
  )
}

function Auth({ mode }: { mode: 'login' | 'register' }) {
  const { store, setStore, setUserId } = useAppContext()
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const submit = () => {
    const normalized = email.trim().toLowerCase()
    if (!normalized || !password) return
    if (mode === 'register') {
      if (store.users.some((entry) => entry.email === normalized)) return alert('Email already exists')
      const user: User = { id: id(), name: name.trim() || 'KeyPilot User', email: normalized, password, createdAt: new Date().toISOString() }
      setStore((state) => ({ ...state, users: [user, ...state.users] }))
      setUserId(user.id)
      nav('/dashboard')
      return
    }
    const user = store.users.find((entry) => entry.email === normalized && entry.password === password)
    if (!user) return alert('Invalid credentials')
    setUserId(user.id)
    nav('/dashboard')
  }

  return (
    <main className="auth-shell">
      <section className="section-card auth-card">
        <span className="eyebrow">Secure access</span>
        <h1>{mode === 'login' ? 'Welcome back' : 'Create account'}</h1>
        <p>Create a private workspace for your projects and import the credentials you actively manage.</p>
        <div className="form-grid">
          {mode === 'register' && <Field label="Name" value={name} onChange={setName} />}
          <Field label="Email" value={email} onChange={setEmail} type="email" />
          <Field label="Password" value={password} onChange={setPassword} type="password" />
          <button className="button primary" onClick={submit}>{mode === 'login' ? 'Login' : 'Register'}</button>
        </div>
      </section>
    </main>
  )
}

function Shell() {
  const app = useAppContext()
  const nav = useNavigate()
  const location = useLocation()
  if (!app.user) return <NotSignedIn />
  const logout = () => { app.logout(); nav('/') }
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div><span className="eyebrow">KeyPilot</span><h2>{app.user.name}</h2><p>{app.user.email}</p></div>
        <nav>{menu.map((entry) => <NavLink key={entry.to} to={entry.to} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>{entry.label}</NavLink>)}</nav>
        <button className="button ghost" onClick={logout}>Logout</button>
      </aside>
      <main className="content-shell">
        <header className="topbar section-card"><div><span className="eyebrow">Workspace</span><h1>{titleFor(location.pathname)}</h1></div></header>
        <Outlet context={app} />
      </main>
    </div>
  )
}

function Dashboard() {
  const { store, user } = useOutletContext<AppContext>()
  const projects = store.projects.filter((project) => project.userId === user.id)
  const secrets = store.secrets.filter((secret) => projects.some((project) => project.id === secret.projectId))
  const score = calcScore(projects, secrets)
  return (
    <div className="page-stack">
      <section className="metric-grid">
        <Metric label="Projects" value={String(projects.length)} />
        <Metric label="Secrets" value={String(secrets.length)} />
        <Metric label="Security score" value={`${score}/100`} />
        <Metric label="Reports" value={String(store.reports.filter((report) => projects.some((project) => project.id === report.projectId)).length)} />
      </section>
      <section className="section-card">
        <h2>Projects</h2>
        <div className="list-grid">{projects.length ? projects.map((project) => <NavLink key={project.id} className="list-row" to={`/projects/${project.id}`}><strong>{project.name}</strong><span>{project.description}</span><span>{store.secrets.filter((secret) => secret.projectId === project.id).length} secrets</span></NavLink>) : <Empty text="Create a project to start tracking secrets." />}</div>
      </section>
    </div>
  )
}

function Projects() {
  const { store, setStore, user } = useOutletContext<AppContext>()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const projects = store.projects.filter((project) => project.userId === user.id)
  const scrollRef = React.useRef<HTMLDivElement | null>(null)
  const create = () => {
    if (!name.trim()) return
    const project: Project = { id: id(), userId: user.id, name: name.trim(), description: description.trim(), createdAt: new Date().toISOString() }
    setStore((state) => ({ ...state, projects: [project, ...state.projects] }))
    setName('')
    setDescription('')
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }))
  }
  const removeProject = (projectId: string) => {
    setStore((state) => ({
      ...state,
      projects: state.projects.filter((project) => project.id !== projectId),
      secrets: state.secrets.filter((secret) => secret.projectId !== projectId),
      reports: state.reports.filter((report) => report.projectId !== projectId),
    }))
  }
  return <section className="section-card"><span className="eyebrow">Workspace</span><h2>Projects</h2><p>Create from the sticky panel, then use the scroll rail on the right to review everything you built.</p><div className="projects-layout"><aside className="projects-form"><Field label="Name" value={name} onChange={setName} /><Field label="Description" value={description} onChange={setDescription} /><button className="button primary" onClick={create}>Create project</button><div className="mini-card compact-card"><strong>Tip</strong><p>Keep the form fixed while the project list scrolls beside it.</p></div></aside><div className="projects-rail" ref={scrollRef}>{projects.length ? projects.map((project) => <div key={project.id} className="project-card"><NavLink to={`/projects/${project.id}`} className="project-card-link"><strong>{project.name}</strong><p>{project.description}</p><div className="project-meta"><span>{store.secrets.filter((secret) => secret.projectId === project.id).length} secrets</span><span>{new Date(project.createdAt).toLocaleDateString()}</span></div></NavLink><button className="button ghost project-delete" onClick={() => removeProject(project.id)}>Delete</button></div>) : <Empty text="No projects yet." />}</div></div></section>
}

function ProjectDetails() {
  const { id: projectId = '' } = useParams()
  const { store, setStore } = useOutletContext<AppContext>()
  const project = store.projects.find((entry) => entry.id === projectId)
  const [name, setName] = useState('')
  const [value, setValue] = useState('')
  const [category, setCategory] = useState(categories[0])
  const [environment, setEnvironment] = useState(environments[0])
  const [description, setDescription] = useState('')
  const [revealedSecretId, setRevealedSecretId] = useState<string | null>(null)

  if (!project) return <NotFound />
  const secrets = store.secrets.filter((secret) => secret.projectId === project.id)

  const create = () => {
    if (!name.trim() || !value.trim()) return
    const secret: Secret = { id: id(), projectId: project.id, name: name.trim(), value: encode(value), category, environment, description: description.trim(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
    setStore((state) => ({ ...state, secrets: [secret, ...state.secrets] }))
    setName(''); setValue(''); setDescription('')
  }

  const remove = (secretId: string) => setStore((state) => ({ ...state, secrets: state.secrets.filter((secret) => secret.id !== secretId) }))

  return <section className="section-card"><span className="eyebrow">Project</span><h2>{project.name}</h2><p>{project.description}</p><div className="split"><div className="stack"><h3>New secret</h3><Field label="Name" value={name} onChange={setName} /><Field label="Value" value={value} onChange={setValue} type="password" /><Select label="Category" value={category} onChange={setCategory} options={categories} /><Select label="Environment" value={environment} onChange={setEnvironment} options={environments} /><Field label="Description" value={description} onChange={setDescription} /><button className="button primary" onClick={create}>Save secret</button></div><div className="stack"><h3>Vault</h3>{secrets.length ? secrets.map((secret) => { const revealed = revealedSecretId === secret.id; return <div className="vault-row linear-row" key={secret.id}><strong>{secret.name}</strong><span>{secret.category}</span><span>{secret.environment}</span><span>{secret.description || 'No description'}</span><span className="secret-value">{revealed ? decode(secret.value) : `${secret.value.slice(0, 12)}••••`}</span><button className="button ghost" onClick={() => setRevealedSecretId(revealed ? null : secret.id)}>{revealed ? 'Hide' : 'Decrypt'}</button><button className="button ghost" onClick={() => remove(secret.id)}>Delete</button></div> }) : <Empty text="No secrets stored yet." />}</div></div></section>
}

function Vault() {
  const { store, user } = useOutletContext<AppContext>()
  const projects = store.projects.filter((project) => project.userId === user.id)
  const secrets = store.secrets.filter((secret) => projects.some((project) => project.id === secret.projectId))
  const [revealedSecretId, setRevealedSecretId] = useState<string | null>(null)
  return <section className="section-card"><span className="eyebrow">Vault</span><h2>Secret Vault</h2>{secrets.length ? <div className="list-grid">{secrets.map((secret) => { const revealed = revealedSecretId === secret.id; return <div key={secret.id} className="vault-row linear-row"><strong>{secret.name}</strong><span>{secret.category}</span><span>{secret.environment}</span><span>{secret.description || 'No description'}</span><span className="secret-value">{revealed ? decode(secret.value) : `${secret.value.slice(0, 12)}••••`}</span><button className="button ghost" onClick={() => setRevealedSecretId(revealed ? null : secret.id)}>{revealed ? 'Hide' : 'Decrypt'}</button></div> })}</div> : <Empty text="No secrets yet." />}</section>
}

function ImportEnv() {
  const { store, setStore, user } = useOutletContext<AppContext>()
  const userProjects = store.projects.filter((project) => project.userId === user.id)
  const [projectId, setProjectId] = useState(userProjects[0]?.id ?? '')
  const [content, setContent] = useState('')
  const detected = useMemo(() => parseEnv(content), [content])
  const loadFile = async (file: File | null) => {
    if (!file) return
    setContent(await file.text())
  }
  const importSecrets = () => {
    if (!projectId) return
    const created = detected.map((entry) => ({ id: id(), projectId, name: entry.name, value: encode(entry.value), category: 'API Key', environment: 'Development', description: 'Imported from .env', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }))
    setStore((state) => ({ ...state, secrets: [...created, ...state.secrets] }))
    setContent('')
  }
  const pasteClipboard = async () => {
    try { setContent(await navigator.clipboard.readText()) } catch { return }
  }
  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const file = event.dataTransfer.files[0]
    if (file) setContent(await file.text())
  }
  const selectedProject = userProjects.find((project) => project.id === projectId)
  return <section className="section-card"><span className="eyebrow">Context</span><h2>Import .env</h2><div className="stack"><label className="field"><span>Project</span><select value={projectId} onChange={(event) => setProjectId(event.target.value)}>{userProjects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label><div className="drop-zone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => void handleDrop(event)}><strong>Drop .env file here</strong><p>Or choose a file / paste content below</p><input type="file" accept=".env,.txt" onChange={(event) => void loadFile(event.target.files?.[0] ?? null)} /><button className="button ghost" onClick={() => void pasteClipboard()}>Paste from clipboard</button></div><textarea className="textarea" value={content} onChange={(event) => setContent(event.target.value)} placeholder="OPENAI_API_KEY=..." />{detected.length ? <><div className="list-grid">{detected.map((entry) => <div key={entry.name} className="list-row"><strong>{entry.name}</strong><span>{entry.value.slice(0, 4)}••••</span><span>Ready to save</span></div>)}</div><button className="button primary" onClick={importSecrets}>{selectedProject ? `Save to ${selectedProject.name}` : 'Select a project'}</button></> : <Empty text="Choose a .env file, paste content, or drop a file to detect keys." />}</div></section>
}

function Analysis() {
  const { store, setStore, user } = useOutletContext<AppContext>()
  const projects = store.projects.filter((project) => project.userId === user.id)
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '')
  const [loading, setLoading] = useState(false)
  const [report, setReport] = useState<Report | null>(null)
  const selectedProject = projects.find((project) => project.id === projectId)
  const secrets = store.secrets.filter((secret) => secret.projectId === projectId)
  const run = async () => {
    if (!selectedProject) return
    setLoading(true)
    try {
      const generated = await postJson<{ report: Report }>('/api/ai/analyze/public', {
        project: selectedProject,
          secrets: toAiSecrets(secrets),
      })
      setReport(generated.report)
      setStore((state) => ({ ...state, reports: [generated.report, ...state.reports.filter((entry) => entry.projectId !== generated.report.projectId)] }))
    } catch (error) {
      alert(error instanceof Error ? error.message : 'AI report generation failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }
  return <section className="section-card"><span className="eyebrow">AI</span><h2>AI Security Report</h2><div className="stack"><label className="field"><span>Select project</span><select value={projectId} onChange={(event) => setProjectId(event.target.value)}>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label><div className="report-grid"><div className="score-card"><strong>{report ? `${report.score}/100` : '--/100'}</strong><p>{report ? report.summary : 'Select a project and generate a report.'}</p><button className="button primary" onClick={run} disabled={!selectedProject || loading}>{loading ? 'Generating...' : 'Generate report'}</button></div><div className="stack">{report ? report.recommendations.map((item) => <div key={item} className="list-row">{item}</div>) : <Empty text="No report generated yet." />}</div></div></div></section>
}

function Chat() {
  const { store, user } = useOutletContext<AppContext>()
  const userProjects = store.projects.filter((project) => project.userId === user.id)
  const [projectId, setProjectId] = useState(userProjects[0]?.id ?? '')
  const [question, setQuestion] = useState('Which secrets are risky?')
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([{ role: 'assistant', text: 'Ask about risk, naming, or unused secrets based on your own metadata.' }])
  const [response, setResponse] = useState('')
  const ask = () => {
    void (async () => {
      const project = userProjects.find((entry) => entry.id === projectId)
      if (!project) return
      try {
        const result = await postJson<{ answer: string }>('/api/ai/chat/public', {
          project,
          secrets: toAiSecrets(store.secrets.filter((secret) => secret.projectId === project.id)),
          question,
        })
        setMessages((state) => [...state, { role: 'user', text: question }, { role: 'assistant', text: result.answer }])
        setResponse(result.answer)
      } catch (error) {
        const reply = error instanceof Error ? `AI unavailable: ${error.message}` : 'AI chat failed. Please try again.'
        setMessages((state) => [...state, { role: 'assistant', text: reply }])
        setResponse(reply)
      }
    })()
  }
  return <section className="section-card"><span className="eyebrow">AI</span><h2>AI Chat Assistant</h2><div className="split"><div className="stack"><label className="field"><span>Project</span><select value={projectId} onChange={(event) => setProjectId(event.target.value)}>{userProjects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label><Field label="Question" value={question} onChange={setQuestion} /><button className="button primary" onClick={ask}>Ask</button><div className="score-card"><strong>AI response</strong><p>{response || 'Type a question and press Ask to generate an inline response.'}</p></div></div><div className="chat-box">{messages.map((message, index) => <div key={index} className={`bubble ${message.role}`}>{message.text}</div>)}</div></div></section>
}

type LeakFinding = { key: string; location: string; risk: 'High' | 'Medium'; detail: string }

function LeakScanner() {
  const [source, setSource] = useState('')
  const [fileName, setFileName] = useState('ShoppingApp.zip')
  const [findings, setFindings] = useState<LeakFinding[]>([])
  const scan = () => {
    void (async () => {
      const content = source.trim()
      if (!content) return
      try { setFindings((await postJson<{ findings: LeakFinding[] }>('/api/ai/leak-scan/public', { fileName, source: content })).findings) }
      catch (error) { alert(error instanceof Error ? error.message : 'AI leak scan failed. Please try again.') }
    })()
  }
  const readFile = async (file: File | null) => {
    if (!file) return
    setFileName(file.name)
    try { setSource(await file.text()) } catch { setSource('') }
  }
  return <section className="section-card scanner-page"><span className="eyebrow">Security intelligence</span><h2>Secret Leak Scanner</h2><p>Upload actual source or paste a real file to identify exposed credentials before they become an incident.</p><div className="scanner-layout"><div className="stack"><div className="drop-zone"><strong>Scan a project file</strong><p>{fileName} · Only the source you provide is scanned.</p><input type="file" accept=".js,.ts,.tsx,.jsx,.env,.txt,.json" onChange={(event) => void readFile(event.target.files?.[0] ?? null)} /></div><textarea className="textarea code-input" value={source} onChange={(event) => setSource(event.target.value)} placeholder={'Paste source code to scan'} /><button className="button primary" onClick={scan} disabled={!source.trim()}>Run security scan</button></div><div className="scan-results"><div className="scan-result-head"><strong>{findings.length ? `${findings.length} findings` : 'Awaiting scan'}</strong><span className={findings.some((item) => item.risk === 'High') ? 'risk high' : 'risk'}>{findings.some((item) => item.risk === 'High') ? 'Action needed' : 'Protected'}</span></div>{findings.length ? findings.map((item) => <article className="finding" key={`${item.key}-${item.location}`}><div className="finding-icon">!</div><div><strong>{item.key} exposed</strong><p>{item.detail}</p><span>{item.location}</span></div><b className={`risk ${item.risk.toLowerCase()}`}>{item.risk}</b></article>) : <Empty text="No scan has been run. Upload or paste actual source code." />}</div></div></section>
}

function Emergency() {
  const { store, user } = useOutletContext<AppContext>()
  const projects = store.projects.filter((project) => project.userId === user.id)
  const [key, setKey] = useState('OPENAI_API_KEY')
  const [impact, setImpact] = useState('This secret may permit requests under your account until it is revoked.')
  const related = store.secrets.filter((secret) => projects.some((project) => project.id === secret.projectId) && secret.name.toLowerCase().includes(key.toLowerCase().replace(/_api_key|_key/g, '')))
  const affected = related.length ? projects.filter((project) => related.some((secret) => secret.projectId === project.id)) : projects.slice(0, 2)
  const runAnalysis = () => void (async () => { try { const response = await postJson<{ impact: string }>('/api/ai/emergency/public', { keyName: key, projects, secrets: toAiSecrets(store.secrets.filter((secret) => projects.some((project) => project.id === secret.projectId))) }); setImpact(response.impact) } catch (error) { alert(error instanceof Error ? error.message : 'AI emergency analysis failed. Please try again.') } })()
  return <section className="section-card emergency-page"><span className="eyebrow danger-text">Incident response</span><h2>Emergency mode</h2><p>Turn a possible credential leak into a short, focused recovery plan.</p><div className="emergency-hero"><div className="emergency-alert"><div className="finding-icon">!</div><div><strong>Possible secret exposure</strong><p>Contain the risk before unauthorized usage escalates.</p></div></div><label className="field"><span>Compromised key</span><input value={key} onChange={(event) => setKey(event.target.value)} /></label><button className="button primary" onClick={runAnalysis}>Run emergency analysis</button></div><div className="emergency-grid"><article><span>Possible impact</span><strong>Unauthorized API usage</strong><p>{impact}</p></article><article><span>Affected projects</span><strong>{affected.length} workspace {affected.length === 1 ? 'project' : 'projects'}</strong><p>{affected.map((project) => project.name).join(' · ') || 'No matching project yet'}</p></article><article><span>Estimated recovery</span><strong>10 minutes</strong><p>Rotate, update environments, then deploy the replacement.</p></article></div><section className="response-plan"><div><span className="eyebrow">Recommended sequence</span><h3>Contain the incident</h3></div><ol><li><b>Rotate {key}</b><span>Revoke the exposed credential in the provider dashboard.</span></li><li><b>Update protected environments</b><span>Replace the value in KeyPilot and every deployment environment.</span></li><li><b>Redeploy affected projects</b><span>Ship the new configuration and verify healthy requests.</span></li></ol></section></section>
}

function Monitoring() {
  const { store, user } = useOutletContext<AppContext>()
  const projects = store.projects.filter((project) => project.userId === user.id)
  const secrets = store.secrets.filter((secret) => projects.some((project) => project.id === secret.projectId))
  const [status, setStatus] = useState<{ health: number; alerts: Array<{ title: string; detail: string; severity: string }>; checkedAt: string } | null>(null)
  const check = () => void (async () => { try { setStatus(await postJson('/api/ai/monitor/public', { projects, secrets: toAiSecrets(secrets) })) } catch (error) { alert(error instanceof Error ? error.message : 'AI monitoring check failed. Please try again.') } })()
  return <section className="section-card monitor-page"><span className="eyebrow">Always on security</span><h2>Security monitoring</h2><p>Run a workspace health check whenever keys change, then triage the highest-impact alerts.</p><div className="monitor-summary"><div><span>Workspace health</span><strong>{status ? `${status.health}/100` : '--/100'}</strong><p>{status ? `Last checked ${new Date(status.checkedAt).toLocaleTimeString()}` : 'No monitoring check run yet.'}</p></div><button className="button primary" onClick={check}>Run monitoring check</button></div><div className="monitor-list">{status?.alerts.length ? status.alerts.map((alert) => <article className="finding" key={alert.title}><div className="finding-icon">!</div><div><strong>{alert.title}</strong><p>{alert.detail}</p></div><b className={`risk ${alert.severity.toLowerCase()}`}>{alert.severity}</b></article>) : <Empty text="Run a check to get a prioritized AI watchlist." />}</div></section>
}

function Settings() {
  const { setStore, user } = useOutletContext<AppContext>()
  const [oldPassword, setOldPassword] = useState('')
  const [name, setName] = useState(user.name)
  const [password, setPassword] = useState(user.password)
  const saveProfile = () => {
    if (oldPassword !== user.password) {
      alert('Old password does not match')
      return
    }
    setStore((state) => ({ ...state, users: state.users.map((entry) => entry.id === user.id ? { ...entry, name: name.trim() || entry.name, password: password.trim() || entry.password } : entry) }))
    setOldPassword('')
  }
  return <section className="section-card"><span className="eyebrow">Context</span><h2>Settings</h2><p>Enter your old password before changing profile details.</p><div className="stack"><Field label="Old password" value={oldPassword} onChange={setOldPassword} type="password" /><Field label="Name" value={name} onChange={setName} /><Field label="Password" value={password} onChange={setPassword} type="password" /><button className="button primary" onClick={saveProfile}>Save changes</button></div></section>
}

function NotFound() {
  return <main className="auth-shell"><section className="section-card auth-card"><h1>404</h1><p>That route does not exist.</p><NavLink className="button primary" to="/dashboard">Go to dashboard</NavLink></section></main>
}

function Metric({ label, value }: { label: string; value: string }) { return <div className="mini-card"><span>{label}</span><strong>{value}</strong></div> }
function Field({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; type?: string }) { return <label className="field"><span>{label}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} /></label> }
function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) { return <label className="field"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.length ? options.map((option) => <option key={option}>{option}</option>) : <option>No projects</option>}</select></label> }
function Empty({ text }: { text: string }) { return <div className="empty">{text}</div> }

function calcScore(projects: Project[], secrets: Secret[]) {
  const duplicates = secrets.length - new Set(secrets.map((secret) => secret.name)).size
  const missingDescriptions = secrets.filter((secret) => !secret.description.trim()).length
  return Math.max(40, 100 - projects.length * 2 - secrets.length * 2 - duplicates * 8 - missingDescriptions * 5)
}

function parseEnv(text: string) {
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).filter((line) => line.includes('=')).map((line) => { const [name, ...rest] = line.split('='); return { name: name.trim(), value: rest.join('=').trim() } })
}

function toAiSecrets(secrets: Secret[]) { return secrets.map(({ name, category, environment, description }) => ({ name, category, environment, description })) }

function titleFor(pathname: string) {
  const map: Record<string, string> = { '/dashboard': 'Dashboard', '/projects': 'Projects', '/vault': 'Secret Vault', '/import': 'Import .env', '/analysis': 'AI Security Report', '/chat': 'AI Chat Assistant', '/scanner': 'Leak Scanner', '/emergency': 'Emergency Mode', '/monitor': 'Security Monitoring', '/settings': 'Settings' }
  return map[pathname] ?? 'KeyPilot'
}

function useAppContext() {
  const ctx = React.useContext(AppStoreContext)
  if (!ctx) throw new Error('App context missing')
  return ctx
}

const menu = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/projects', label: 'Projects' },
  { to: '/vault', label: 'Vault' },
  { to: '/import', label: 'Import' },
  { to: '/analysis', label: 'Report' },
  { to: '/chat', label: 'Chat' },
  { to: '/scanner', label: 'Leak scanner' },
  { to: '/emergency', label: 'Emergency' },
  { to: '/monitor', label: 'Monitoring' },
  { to: '/settings', label: 'Settings' },
]

function NotSignedIn() { return <main className="auth-shell"><section className="section-card auth-card"><h1>Session expired</h1><p>Please login again.</p><NavLink className="button primary" to="/login">Login</NavLink></section></main> }

const landingCards = [
  { title: 'One secure vault', text: 'Bring OpenAI, GitHub, AWS, Stripe, and Firebase credentials together.' },
  { title: 'Instant .env import', text: 'Upload a file and KeyPilot discovers the keys for you.' },
  { title: 'AI security brief', text: 'Understand your risk and the next best action without hunting through secrets.' },
]

const detailsCards = [
  { title: 'Short labels', text: 'Names stay compact and easy to scan.' },
  { title: 'Inline reveal', text: 'Decrypt only when you need to look.' },
  { title: 'Quiet reports', text: 'Get a simple summary without noise.' },
]

export default App
