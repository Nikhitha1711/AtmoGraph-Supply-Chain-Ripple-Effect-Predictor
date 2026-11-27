import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, Blocks, ChevronRight, CircleDot, Clock3, Database,
  Globe2, Layers3, LayoutDashboard, MapPin, Network, Route, Scan, Waypoints } from 'lucide-react'
import NetworkMap, { stages } from './NetworkMap'
import './style.css'

const views = { overview: 'Overview', network: 'Supply chain network', lanes: 'Shipping lanes' }
function currentView() {
  const key = window.location.hash.slice(1)
  return Object.hasOwn(views, key) ? key : 'overview'
}

function Sidebar({ view }) {
  return <aside><div className="brand"><span className="brand-icon"><Waypoints size={29} /></span>AtmoGraph</div>
    <div className="nav-group"><p className="label">Workspace</p><nav aria-label="Workspace">
      {Object.entries({ overview: LayoutDashboard, network: Network, lanes: Route }).map(([key, Icon]) =>
        <a key={key} href={'#' + key} aria-current={view === key ? 'page' : undefined}>
          <Icon size={18} />{views[key]}</a>)}
    </nav></div>
    <div className="side-footer"><div className="side-icon"><Layers3 size={19} /></div>
      <div><strong>Internship workspace</strong><small>Week 1 · Foundation</small></div></div>
  </aside>
}

function Metrics({ graph }) {
  const countries = new Set(graph.nodes.map(node => node.country)).size
  const average = graph.edges.length
    ? (graph.edges.reduce((sum, lane) => sum + lane.days, 0) / graph.edges.length).toFixed(1) : '—'
  const metrics = [
    ['Facilities', graph.nodes.length, 'Network nodes', Blocks, 'mint'],
    ['Shipping lanes', graph.edges.length, 'Directed connections', Route, 'blue'],
    ['Countries', countries, 'Geographic coverage', Globe2, 'purple'],
    ['Avg. transit', average, 'Baseline per lane', Clock3, 'amber'],
  ]
  return <section className="metrics" aria-label="Network summary">
    {metrics.map(([label, value, note, Icon, color]) => <article className={'metric ' + color} key={label}>
      <div className="metric-title">{label}<span><Icon size={18} /></span></div>
      <strong>{value}{label === 'Avg. transit' && <em>days</em>}</strong><small>{note}</small>
    </article>)}
  </section>
}

function LaneTable({ graph, lanes, title, overview = false }) {
  const byId = new Map(graph.nodes.map(node => [node.id, node.name]))
  return <section className="panel"><header><div className="heading"><Route size={19} /><h2>{title}</h2></div>
    {overview && <a href="#lanes">View all lanes <ChevronRight size={15}/></a>}</header>
    <div className="scroll-table"><table><thead><tr><th>Origin</th><th>Destination</th><th>Transit</th></tr></thead>
    <tbody>{lanes.map(lane => <tr key={lane.source + '/' + lane.target}>
      <td>{byId.get(lane.source)}</td><td>{byId.get(lane.target)}</td><td>{lane.days} d</td></tr>)}</tbody></table></div>
  </section>
}

function Details({ graph, facility, onSelect }) {
  const Icon = stages[facility.kind].icon
  return <section className="panel"><header><div className="heading"><Scan size={19}/><h2>Node details</h2></div></header>
    <div className="details"><label htmlFor="facility">Selected facility</label>
      <select id="facility" value={facility.id} onChange={event => onSelect(event.target.value)}>
        {graph.nodes.map(node => <option key={node.id} value={node.id}>{node.name}</option>)}
      </select>
      <div className="facility-summary" style={{ '--accent': stages[facility.kind].color }}><span className="node-icon"><Icon size={22}/></span>
        <div><strong>{facility.activity}</strong><small>{facility.kind} · {facility.id}</small></div></div>
      <div className="place"><MapPin size={15}/>{facility.city}, {facility.country}</div></div>
  </section>
}

function Workspace({ graph, view, selected, onSelect }) {
  if (graph.nodes.length === 0) return <div className="notice">The network is empty. Run the seed command in the Week 1 guide, then refresh.</div>
  const facility = graph.nodes.find(node => node.id === selected) ?? graph.nodes[0]
  const lanes = graph.edges.filter(lane => lane.source === facility.id || lane.target === facility.id)
  return <>
    {view === 'overview' && <Metrics graph={graph}/>}
    {view === 'lanes' ? <LaneTable graph={graph} lanes={graph.edges} title="Lane directory" /> : <>
      <section className="panel topology"><header><div className="heading"><Waypoints size={20}/><h2>Network topology</h2></div>
        <span className="muted map-label"><CircleDot size={14}/> Directed graph</span></header>
        <NetworkMap graph={graph} selected={facility.id} onSelect={onSelect}/>
        <div className="map-footer"><div className="legend">{Object.entries(stages).map(([name, stage]) =>
          <span key={name}><i style={{ background: stage.color }}/>{name}</span>)}</div>
          <small>Origin <ArrowRight size={13}/> Destination</small></div>
      </section>
      <div className="lower"><Details graph={graph} facility={facility} onSelect={onSelect}/>
        <LaneTable graph={graph} lanes={lanes} title="Connected lanes" overview /></div>
    </>}
  </>
}

const headings = {
  overview: ['Network overview', 'A baseline view of facilities, shipping lanes and transit times.'],
  network: ['Supply chain network', 'Select a facility to inspect its role and connected shipping lanes.'],
  lanes: ['Shipping lanes', 'Explore the origin, destination and baseline transit time of each lane.'],
}

function App() {
  const [view, setView] = useState(currentView)
  const [graph, setGraph] = useState(null)
  const [selected, setSelected] = useState('MFG-01')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const change = () => setView(currentView())
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setError('')
      try {
        const response = await fetch('/api/network', { signal: controller.signal })
        if (!response.ok) throw new Error()
        setGraph(await response.json())
      } catch {
        if (!controller.signal.aborted) setError('Could not load the network. Check that FastAPI and the configured data source are available.')
      }
    }
    load()
    return () => controller.abort()
  }, [attempt])
  return <div className={'app view-' + view}><Sidebar view={view}/><main>
    <div className="topbar"><span><Layers3 size={15}/> Workspace <ChevronRight size={13}/> <b>{views[view]}</b></span>
      <span className="snapshot"><Database size={15}/>{graph?.source === 'neo4j' ? 'AuraDB · Synthetic data' : graph ? 'Local · Synthetic data' : 'Week 1 workspace'}</span></div>
    <div className="content"><div className="eyebrow"><i/> Electronics supply chain</div>
      <h1>{headings[view][0]}</h1><p className="subtitle">{headings[view][1]}</p>
      {error ? <div className="notice" role="alert">{error} <button onClick={() => setAttempt(attempt + 1)}>Retry</button></div>
        : graph ? <Workspace graph={graph} view={view} selected={selected} onSelect={setSelected}/>
        : <p role="status">Loading network…</p>}
    </div></main></div>
}

createRoot(document.getElementById('root')).render(<App/>)
