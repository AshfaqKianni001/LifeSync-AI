import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowDown, ArrowRight, Database, Play, RefreshCw } from 'lucide-react';
import { useLifeSync } from '../context/LifeSyncContext';

const PIPELINE_STAGES = [
  'User Events',
  'Data Ingestion',
  'Validation',
  'Processing',
  'Storage',
  'AI Agents',
  'Analytics',
  'User Dashboard',
];

export const PipelinePage: React.FC = () => {
  const { state, theme, ingestPipelineEvent } = useLifeSync();
  const [pulseIndex, setPulseIndex] = useState(0);
  const [sending, setSending] = useState(false);

  const stats = useMemo(() => {
    const total = state.pipelineEvents.length;
    const processed = state.pipelineEvents.filter((e) => e.status === 'processed').length;
    const retried = state.pipelineEvents.filter((e) => e.status === 'retried').length;
    const failed = state.pipelineEvents.filter((e) => e.status === 'failed').length;
    const avgLatency = total > 0
      ? Math.round(state.pipelineEvents.reduce((s, e) => s + e.latencyMs, 0) / total)
      : 0;
    return { total, processed, retried, failed, avgLatency };
  }, [state.pipelineEvents]);

  const throughputData = useMemo(() => {
    return [...state.pipelineEvents]
      .slice(0, 12)
      .reverse()
      .map((e, idx) => ({
        seq: `#${idx + 1}`,
        latencyMs: e.latencyMs,
        domain: e.domain,
      }));
  }, [state.pipelineEvents]);

  const emitTestEvent = async () => {
    setSending(true);
    try {
      await ingestPipelineEvent(
        'pipeline.manual_probe',
        'telemetry',
        `Validated real-time event probe at ${new Date().toLocaleTimeString()}`
      );
      for (let i = 0; i < PIPELINE_STAGES.length; i++) {
        setPulseIndex(i);
        await new Promise((r) => setTimeout(r, 120));
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">Big Data Engineering &amp; Live Data Pipeline</h1>
          <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
            Lightweight persistent event-processing engine capturing real application mutations, duplicate checks, and latency metrics.
          </p>
        </div>

        <button
          onClick={() => void emitTestEvent()}
          disabled={sending}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg ls-btn-primary text-xs font-semibold disabled:opacity-60"
        >
          {sending ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
          Emit Validated Event
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ls-card p-5">
          <p className="text-xs text-[#8f8f8f]">Incoming Events</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums">{stats.total}</p>
        </div>
        <div className="ls-card p-5">
          <p className="text-xs text-[#8f8f8f]">Processed Successfully</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#3a843f] dark:text-[#53b559]">{stats.processed}</p>
        </div>
        <div className="ls-card p-5">
          <p className="text-xs text-[#8f8f8f]">Retried / Deduplicated</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-amber-500">{stats.retried + stats.failed}</p>
        </div>
        <div className="ls-card p-5">
          <p className="text-xs text-[#8f8f8f]">Avg Validation Latency</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums">{stats.avgLatency} ms</p>
        </div>
      </div>

      {/* Animated Stage Flow */}
      <div className="ls-card p-6 overflow-x-auto">
        <h2 className="text-sm font-semibold mb-4">End-to-End Pipeline Stages</h2>
        <div className="flex items-center gap-2 min-w-[760px]">
          {PIPELINE_STAGES.map((stage, i) => {
            const active = i === pulseIndex;
            return (
              <React.Fragment key={stage}>
                <motion.div
                  animate={{ scale: active ? 1.04 : 1 }}
                  className={`flex-1 p-3 rounded-lg border text-center text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#3a843f] bg-[#53b559]/15 text-[#2c6732] dark:text-[#83d197]'
                      : 'border-black/10 dark:border-white/12 bg-[#f3f3f3] dark:bg-[#262626]'
                  }`}
                >
                  {stage}
                </motion.div>
                {i < PIPELINE_STAGES.length - 1 && (
                  <ArrowRight className="w-4 h-4 text-[#8f8f8f] shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Throughput Chart + Stacked Architecture Diagram */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 ls-card p-6">
          <h2 className="text-base font-semibold font-display mb-4">Ingestion &amp; Validation Latency (ms)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={throughputData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.14} />
                <XAxis dataKey="seq" tick={{ fontSize: 11, fill: theme === 'dark' ? '#afafaf' : '#5d5d5d' }} />
                <YAxis tick={{ fontSize: 11, fill: theme === 'dark' ? '#afafaf' : '#5d5d5d' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#1b1b1b' : '#ffffff',
                    border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)'}`,
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="latencyMs" stroke="#3a843f" fill="#53b559" fillOpacity={0.22} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 ls-card p-6 space-y-2.5">
          <div className="flex items-center gap-2 text-[#3b82f6] mb-1">
            <Database className="w-4 h-4" />
            <h2 className="text-base font-semibold font-display">Scale-Out Architecture Layers</h2>
          </div>

          <div className="flex flex-col items-center gap-2 text-center">
            <div className="w-full py-2 px-3 rounded-lg border border-black/12 dark:border-white/14">
              <p className="text-xs font-semibold">Express + Client Telemetry Sources</p>
            </div>
            <ArrowDown className="w-3.5 h-3.5 text-[#8f8f8f]" />
            <div className="w-full py-2 px-3 rounded-lg bg-[#2563eb]/10 border border-[#2563eb]/20">
              <p className="text-xs font-semibold">Apache Kafka</p>
              <p className="text-[11px] text-[#5d5d5d] dark:text-[#cdcdcd] font-mono">lifesync.&lt;domain&gt;.events.v1</p>
            </div>
            <ArrowDown className="w-3.5 h-3.5 text-[#8f8f8f]" />
            <div className="w-full py-2 px-3 rounded-lg bg-[#8b5cf6]/10 border border-[#8b5cf6]/20">
              <p className="text-xs font-semibold">Apache Spark Structured Streaming</p>
              <p className="text-[11px] text-[#5d5d5d] dark:text-[#cdcdcd]">Cleaning, validation &amp; Bronze → Silver</p>
            </div>
            <ArrowDown className="w-3.5 h-3.5 text-[#8f8f8f]" />
            <div className="w-full py-2 px-3 rounded-lg bg-[#16a34a]/12 border border-[#16a34a]/25">
              <p className="text-xs font-semibold text-[#2c6732] dark:text-[#83d197]">Firestore + Live User Dashboard</p>
              <p className="text-[11px] text-[#5d5d5d] dark:text-[#cdcdcd]">Status: Built-in Processor Active</p>
            </div>
          </div>
        </div>
      </div>

      {/* Audit Event Log */}
      <div className="ls-card overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-black/8 dark:border-white/10 text-xs text-[#8f8f8f]">
            <tr>
              <th className="py-3 px-4">Event Type</th>
              <th className="py-3 px-4">Domain</th>
              <th className="py-3 px-4">Summary</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Latency</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/6 dark:divide-white/8">
            {state.pipelineEvents.slice(0, 20).map((ev) => (
              <tr key={ev.id} className="hover:bg-[#f3f3f3]/60 dark:hover:bg-[#262626]/60">
                <td className="py-2.5 px-4 font-mono text-xs">{ev.eventType}</td>
                <td className="py-2.5 px-4 text-xs">{ev.domain}</td>
                <td className="py-2.5 px-4 text-xs text-[#5d5d5d] dark:text-[#cdcdcd]">{ev.summary}</td>
                <td className="py-2.5 px-4 text-xs font-medium text-[#3a843f] dark:text-[#53b559]">{ev.status}</td>
                <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">{ev.latencyMs} ms</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
