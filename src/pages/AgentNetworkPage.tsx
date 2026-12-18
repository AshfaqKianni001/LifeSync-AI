import React, { useMemo, useState } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Activity, Bot, Play } from 'lucide-react';
import { useLifeSync } from '../context/LifeSyncContext';

interface AgentMeta {
  id: string;
  name: string;
  domain: string;
  color: string;
  description: string;
  position: { x: number; y: number };
}

const AGENTS: AgentMeta[] = [
  {
    id: 'master',
    name: 'Master Orchestration',
    domain: 'Coordinator',
    color: '#8b5cf6',
    description: 'Synthesizes user intent, routes sub-tasks to specialist agents, and generates unified recommendations.',
    position: { x: 280, y: 155 },
  },
  {
    id: 'finance',
    name: 'Finance Agent',
    domain: 'Budgets & PKR',
    color: '#3a843f',
    description: 'Analyzes Cash, Bank, Easypaisa, and JazzCash transactions, recurring bills, and savings goals.',
    position: { x: 20, y: 20 },
  },
  {
    id: 'education',
    name: 'Education Agent',
    domain: 'Academics',
    color: '#2563eb',
    description: 'Tracks semester deadlines, CGPA rules, attendance thresholds, and builds personalized study plans.',
    position: { x: 540, y: 20 },
  },
  {
    id: 'productivity',
    name: 'Productivity Agent',
    domain: 'Tasks & Schedule',
    color: '#0891b2',
    description: 'Detects calendar conflicts, optimizes Kanban priorities, and coordinates Pomodoro blocks.',
    position: { x: 20, y: 280 },
  },
  {
    id: 'lifestyle',
    name: 'Lifestyle Agent',
    domain: 'Wellness & Islamic',
    color: '#d97706',
    description: 'Monitors routine consistency, hydration/sleep logs, and optional prayer & Quran milestones.',
    position: { x: 540, y: 280 },
  },
  {
    id: 'document',
    name: 'Document Agent',
    domain: 'Vault & OCR',
    color: '#dc2626',
    description: 'Extracts receipt amounts, summarizes uploaded lecture PDFs, and monitors expiry dates.',
    position: { x: 140, y: 400 },
  },
  {
    id: 'family',
    name: 'Family Agent',
    domain: 'Household',
    color: '#7c3aed',
    description: 'Coordinates shared shopping lists, utility bills, and role-scoped household tasks.',
    position: { x: 420, y: 400 },
  },
];

export const AgentNetworkPage: React.FC = () => {
  const { state, theme, runAiOrchestrator } = useLifeSync();
  const [selectedId, setSelectedId] = useState<string>('master');
  const [busy, setBusy] = useState(false);
  const [liveReply, setLiveReply] = useState('');

  const selectedAgent = AGENTS.find((a) => a.id === selectedId) || AGENTS[0];

  const nodes: Node[] = useMemo(
    () =>
      AGENTS.map((a) => {
        const runs = state.agentRuns.filter((r) => r.agentName.includes(a.name.split(' ')[0])).length;
        const isSelected = a.id === selectedId;
        return {
          id: a.id,
          position: a.position,
          data: {
            label: `${a.name}\n${a.domain} · ${runs} runs`,
          },
          style: {
            background: isSelected ? a.color : theme === 'dark' ? '#1b1b1b' : '#ffffff',
            color: isSelected ? '#ffffff' : theme === 'dark' ? '#ededed' : '#0d0d0d',
            border: isSelected
              ? '2px solid #53b559'
              : `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)'}`,
            borderRadius: '12px',
            padding: '10px 14px',
            fontSize: '12px',
            fontWeight: 600,
            whiteSpace: 'pre-line',
            width: 185,
          },
        };
      }),
    [selectedId, state.agentRuns, theme]
  );

  const edges: Edge[] = useMemo(
    () =>
      AGENTS.filter((a) => a.id !== 'master').map((a) => ({
        id: `e-master-${a.id}`,
        source: 'master',
        target: a.id,
        animated: true,
        style: { stroke: a.color, strokeWidth: 1.75, strokeDasharray: '4 4' },
      })),
    []
  );

  const runSelectedAgent = async () => {
    setBusy(true);
    setLiveReply('');
    try {
      const res = await runAiOrchestrator(
        `Run a focused diagnostic check using ${selectedAgent.name} on my current workspace records and summarize the top actionable insight.`,
        'en',
        selectedAgent.name
      );
      setLiveReply(res.reply);
    } catch (err) {
      setLiveReply(err instanceof Error ? err.message : 'Agent execution error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display">Autonomous AI Agent Network</h1>
        <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
          Interactive multi-agent topology powered by React Flow. Click any agent node to inspect real execution history or run a focused check.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 h-[480px] ls-card overflow-hidden bg-[#f7f7f7] dark:bg-[#0a0a0a]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            fitView
            onNodeClick={(_e, node) => setSelectedId(node.id)}
          >
            <Background color={theme === 'dark' ? '#303030' : '#d4d4d4'} gap={20} />
            <Controls />
            <MiniMap
              nodeColor="#8b5cf6"
              maskColor={theme === 'dark' ? 'rgba(0,0,0,0.75)' : 'rgba(252,252,252,0.75)'}
            />
          </ReactFlow>
        </div>

        <div className="lg:col-span-4 ls-card p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2" style={{ color: selectedAgent.color }}>
              <Bot className="w-5 h-5" />
              <h2 className="text-base font-semibold font-display">{selectedAgent.name}</h2>
            </div>
            <p className="text-xs text-[#8f8f8f]">Domain: {selectedAgent.domain}</p>
            <p className="text-sm text-[#5d5d5d] dark:text-[#cdcdcd] leading-relaxed">
              {selectedAgent.description}
            </p>
          </div>

          <button
            onClick={() => void runSelectedAgent()}
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg ls-btn-primary text-xs font-semibold disabled:opacity-60"
          >
            <Play className="w-3.5 h-3.5" />
            {busy ? 'Executing Agent...' : `Run ${selectedAgent.name}`}
          </button>

          {liveReply && (
            <div className="ls-tile p-3 text-xs leading-relaxed">
              {liveReply}
            </div>
          )}
        </div>
      </div>

      {/* Real Execution Logs */}
      <div className="ls-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#3a843f] dark:text-[#53b559]" />
            <h2 className="text-base font-semibold font-display">Recorded Agent Execution Logs</h2>
          </div>
          <span className="text-xs text-[#8f8f8f]">Real backend runs from this workspace</span>
        </div>
        <div className="divide-y divide-black/8 dark:divide-white/10">
          {state.agentRuns.map((run) => (
            <div key={run.id} className="py-3 text-sm space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#8b5cf6]">{run.agentName}</span>
                <span className="font-mono tabular-nums text-[#8f8f8f]">{run.latencyMs} ms</span>
              </div>
              <p className="text-xs text-[#8f8f8f]">Prompt: {run.prompt}</p>
              <p className="text-xs text-[#0d0d0d] dark:text-[#ededed]">{run.recommendation}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
