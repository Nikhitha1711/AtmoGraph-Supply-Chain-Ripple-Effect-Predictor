import { useMemo } from 'react'
import { Background, Controls, Handle, MarkerType, Position, ReactFlow } from '@xyflow/react'
import { Boxes, Factory, Store, Warehouse } from 'lucide-react'
import '@xyflow/react/dist/style.css'

export const stages = {
  Supplier: { icon: Boxes, color: '#68dfc1' },
  Factory: { icon: Factory, color: '#87abff' },
  Hub: { icon: Warehouse, color: '#ba9cff' },
  Market: { icon: Store, color: '#efbd72' },
}

function FacilityNode({ data }) {
  const Icon = stages[data.kind].icon
  return <div className={'facility-node' + (data.active ? ' active-node' : '')}
    style={{ '--accent': stages[data.kind].color }}>
    <Handle type="target" position={Position.Left} />
    <span className="node-icon"><Icon size={23} /></span>
    <div><strong>{data.name}</strong><small>{data.city}</small></div>
    <Handle type="source" position={Position.Right} />
  </div>
}

const nodeTypes = { facility: FacilityNode }

export default function NetworkMap({ graph, selected, onSelect }) {
  const nodes = useMemo(() => Object.keys(stages).flatMap((kind, column) => {
    const facilities = graph.nodes.filter(node => node.kind === kind)
      .sort((a, b) => a.id.localeCompare(b.id))
    return facilities.map((node, row) => ({
      id: node.id, type: 'facility', data: { ...node, active: node.id === selected },
      ariaLabel: node.name + ', ' + kind + ', ' + node.city,
      position: { x: column * 270, y: (row - (facilities.length - 1) / 2) * 105 },
    }))
  }), [graph.nodes, selected])

  const edges = graph.edges.map(lane => {
    const active = lane.source === selected || lane.target === selected
    const color = active ? '#66d8bd' : '#537087'
    return { ...lane, id: lane.source + '/' + lane.target,
      style: { stroke: color, strokeWidth: active ? 2.4 : 1.8 },
      markerEnd: { type: MarkerType.ArrowClosed, color, width: 16, height: 16 },
    }
  })
  return <div className="map-canvas">
    <ReactFlow colorMode="dark" nodes={nodes} edges={edges} nodeTypes={nodeTypes}
      onNodeClick={(_, node) => onSelect(node.id)}
      nodesDraggable={false} nodesConnectable={false} edgesFocusable={false}
      deleteKeyCode={null} fitView fitViewOptions={{ padding: 0.10, maxZoom: 1.24 }}
      minZoom={0.16} maxZoom={2}>
      <Background gap={18} size={1.3} color="#2b3c52" />
      <Controls position="bottom-right" showInteractive={false} />
    </ReactFlow>
  </div>
}
