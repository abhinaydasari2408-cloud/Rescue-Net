import React, { useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Cpu,
  GitBranch,
  Loader2,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { api } from '../services/api';
import type { AgentActivity, AgentRosterItem, WorkflowPlanResponse } from '../types';
import { StatusBadge } from '../components/StatusBadge';

interface AgentCenterPageProps {
  onWorkflowApproved: () => void;
  autoOpenRunner?: boolean;
}

export const AgentCenterPage: React.FC<AgentCenterPageProps> = ({
  onWorkflowApproved,
  autoOpenRunner = false,
}) => {
  const [agents, setAgents] = useState<AgentRosterItem[]>([]);
  const [activities, setActivities] = useState<AgentActivity[]>([]);
  const [adkInfo, setAdkInfo] = useState<Record<string, unknown>>({});
  const [plans, setPlans] = useState<WorkflowPlanResponse[]>([]);
  const [activePlan, setActivePlan] = useState<WorkflowPlanResponse | null>(null);

  // Workflow Runner Inputs
  const [location, setLocation] = useState('Rivergate North');
  const [disasterType, setDisasterType] = useState('Flood');
  const [description, setDescription] = useState(
    'Severe embankment flood cutting off Rivergate North. Immediate drinking water, food packets, and trauma medicines needed.',
  );
  const [peopleAffected, setPeopleAffected] = useState(4800);
  const [requestedSupplies, setRequestedSupplies] = useState(
    'Food packets, Drinking water, Medicines',
  );
  const [requestedQty, setRequestedQty] = useState(240);
  const [running, setRunning] = useState(false);
  const [approving, setApproving] = useState(false);
  const [bannerMsg, setBannerMsg] = useState('');

  const loadData = async () => {
    const [ag, act, pl] = await Promise.all([
      api.getAgents(),
      api.getAgentActivities(),
      api.getWorkflowPlans(),
    ]);
    setAgents(ag.agents);
    setAdkInfo(ag.adk_integration);
    setActivities(act.activities);
    setPlans(pl.plans);
    if (!activePlan && pl.plans.length > 0) {
      setActivePlan(pl.plans[0]);
    }
  };

  useEffect(() => {
    loadData().catch(console.error);
  }, []);

  const handleRunWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    setBannerMsg('');
    try {
      const plan = await api.runEmergencyWorkflow({
        location,
        disaster_type: disasterType,
        description,
        people_affected: Number(peopleAffected),
        requested_supplies: requestedSupplies,
        requested_quantity: Number(requestedQty),
      });
      setActivePlan(plan);
      await loadData();
    } finally {
      setRunning(false);
    }
  };

  const handleApprovePlan = async (runId: string) => {
    setApproving(true);
    try {
      const res = await api.approveWorkflowPlan(runId);
      setActivePlan(res.plan);
      setBannerMsg(res.message);
      await loadData();
      onWorkflowApproved();
    } finally {
      setApproving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Multi-Agent AI Command Center</h1>
          <p className="text-xs text-slate-400">
            7 specialized Python/ADK-ready agents orchestrated by the Central AI Coordinator with human-in-the-loop approval.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-300">
          <Cpu className="h-3.5 w-3.5" />
          Orchestrator Mode: <strong>{String(adkInfo.active_mode || 'modular_python_orchestrator')}</strong>
        </div>
      </div>

      {/* Visual Multi-Agent Collaboration Diagram */}
      <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-cyan-400" />
            Multi-Agent Collaboration Architecture
          </h3>
          <span className="text-[11px] text-slate-400">
            Sequential + Conflict-Resolution Pipeline
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-center">
          <div className="lg:col-span-3 space-y-2">
            {[
              { id: '1', name: 'Disaster Detection', step: 'Step 2' },
              { id: '2', name: 'Image Analysis', step: 'Step 3' },
              { id: '3', name: 'Weather Monitoring', step: 'Step 4' },
            ].map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-2 flex items-center justify-between"
              >
                <span className="text-xs font-semibold text-blue-200">{n.name}</span>
                <span className="text-[10px] font-mono text-blue-300">{n.step}</span>
              </div>
            ))}
          </div>

          <div className="hidden lg:flex justify-center text-cyan-400 text-lg font-bold">&rarr;</div>

          <div className="lg:col-span-3">
            <div className="rounded-2xl border-2 border-cyan-400/50 bg-gradient-to-br from-cyan-500/20 to-blue-600/20 p-4 text-center shadow-lg shadow-cyan-500/10">
              <Bot className="h-6 w-6 text-cyan-300 mx-auto" />
              <div className="mt-1.5 text-sm font-bold text-white">Central AI Coordinator</div>
              <div className="text-[11px] text-cyan-200 mt-0.5">
                Task Routing • Conflict Resolution • Plan Synthesis (Step 9)
              </div>
            </div>
          </div>

          <div className="hidden lg:flex justify-center text-cyan-400 text-lg font-bold">&rarr;</div>

          <div className="lg:col-span-3 space-y-2">
            {[
              { id: '4', name: 'Risk Assessment', step: 'Step 5' },
              { id: '5', name: 'Resource Management', step: 'Step 6' },
              { id: '6', name: 'Route Optimization', step: 'Step 7' },
              { id: '7', name: 'Logistics Coordination', step: 'Step 8' },
            ].map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-orange-500/30 bg-orange-500/10 px-3 py-2 flex items-center justify-between"
              >
                <span className="text-xs font-semibold text-orange-200">{n.name}</span>
                <span className="text-[10px] font-mono text-orange-300">{n.step}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Emergency Workflow Runner + Plan Output */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={handleRunWorkflow}
          className={`xl:col-span-5 rounded-2xl border bg-[#0B1221] p-5 space-y-4 ${
            autoOpenRunner ? 'border-orange-500/60 shadow-lg shadow-orange-500/10' : 'border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Automated Emergency Response Runner
            </h3>
            <span className="text-[11px] text-orange-300 font-medium">Steps 1–10</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Affected Location</label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
              >
                <option value="Rivergate North">Rivergate North</option>
                <option value="Harbor District">Harbor District</option>
                <option value="Eastbridge Sector">Eastbridge Sector</option>
                <option value="Metro General Hospital">Metro General Hospital</option>
                <option value="Westgate Shelter">Westgate Shelter</option>
                <option value="Southbay Clinic">Southbay Clinic</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Disaster Type</label>
              <select
                value={disasterType}
                onChange={(e) => setDisasterType(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
              >
                <option value="Flood">Flood</option>
                <option value="Earthquake">Earthquake</option>
                <option value="Cyclone">Cyclone</option>
                <option value="Supply Chain Disruption">Supply Chain Disruption</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Emergency Report Description</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">People Affected</label>
              <input
                type="number"
                min={0}
                value={peopleAffected}
                onChange={(e) => setPeopleAffected(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Requested Units</label>
              <input
                type="number"
                min={1}
                value={requestedQty}
                onChange={(e) => setRequestedQty(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Required Supplies</label>
            <input
              type="text"
              value={requestedSupplies}
              onChange={(e) => setRequestedSupplies(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={running}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition"
          >
            {running ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Executing 7-Agent Orchestration...
              </>
            ) : (
              <>
                <Zap className="h-4 w-4" />
                Run AI Emergency Response
              </>
            )}
          </button>
        </form>

        {/* Coordinated Response Plan & Human Approval */}
        <div className="xl:col-span-7 rounded-2xl border border-slate-800 bg-[#0B1221] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              Coordinated Emergency Response Plan
            </h3>
            {activePlan && <StatusBadge value={activePlan.status} />}
          </div>

          {bannerMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {bannerMsg}
            </div>
          )}

          {activePlan ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-3">
                  <div className="text-[11px] text-slate-400">Priority Assessment</div>
                  <div className="mt-1 text-base font-bold text-white">
                    {activePlan.priority_level} ({activePlan.priority_score}/100)
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-3">
                  <div className="text-[11px] text-slate-400">Proposed Vehicle</div>
                  <div className="mt-1 text-sm font-bold text-cyan-300">
                    {activePlan.dispatch_plan.vehicle_id} • {activePlan.dispatch_plan.starting_point}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#111A2E] p-3">
                  <div className="text-[11px] text-slate-400">Route & ETA</div>
                  <div className="mt-1 text-sm font-bold text-white">
                    {activePlan.route_plan.estimated_distance_km ?? '--'} km •{' '}
                    {activePlan.dispatch_plan.estimated_arrival}
                  </div>
                </div>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {activePlan.steps.map((step, idx) => (
                  <div
                    key={step.agent_id + idx}
                    className="rounded-xl border border-slate-800 bg-[#111A2E]/70 px-3.5 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-cyan-300">
                        {idx + 1}. {step.agent_name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{step.mode}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{step.summary}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-xs text-cyan-100">
                <strong>Conflict Resolution:</strong> {activePlan.conflicts_resolved.join(' ')}
              </div>

              {activePlan.status === 'Pending Human Approval' ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5">
                  <div className="text-xs text-amber-200">{activePlan.safety_notice}</div>
                  <button
                    onClick={() => handleApprovePlan(activePlan.workflow_run_id)}
                    disabled={approving}
                    className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {approving ? 'Approving...' : 'Approve & Stage Delivery'}
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                  Approved by {activePlan.approved_by} — Delivery{' '}
                  <strong className="font-mono">{activePlan.created_delivery_id}</strong> staged and
                  inventory updated.
                </div>
              )}
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-400">
              Click <strong>Run AI Emergency Response</strong> on the left to execute all 7 agents
              and view the coordinated dispatch plan.
            </div>
          )}
        </div>
      </div>

      {/* 8 Agent Status Cards */}
      <div>
        <h3 className="text-sm font-semibold text-white mb-3">
          Agent Roster & Live Status ({agents.length} Agents)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {agents.map((ag) => (
            <div
              key={ag.agent_id}
              className="rounded-2xl border border-slate-800 bg-[#0B1221] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-white">{ag.name}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  {ag.status}
                </span>
              </div>
              <div className="text-[11px] text-cyan-400 font-medium">{ag.role}</div>
              <div className="text-xs text-slate-300">
                <span className="text-slate-500">Task: </span>
                {ag.current_task}
              </div>
              <div className="rounded-lg bg-[#111A2E] p-2 text-[11px] text-slate-400">
                {ag.output_summary}
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                <span>Runs: {ag.history_count}</span>
                <span>
                  {ag.last_activity ? new Date(ag.last_activity).toLocaleTimeString() : 'Standby'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Agent Activity History */}
      <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5">
        <h3 className="text-sm font-semibold text-white mb-3">Agent Activity History</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="py-2 pr-4">Agent</th>
                <th className="py-2 pr-4">Task</th>
                <th className="py-2 pr-4">Output Summary</th>
                <th className="py-2">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {activities.slice(0, 12).map((act) => (
                <tr key={act.activity_id} className="hover:bg-slate-800/30">
                  <td className="py-2.5 pr-4 font-semibold text-cyan-300 whitespace-nowrap">
                    {act.agent_name}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-200">{act.task}</td>
                  <td className="py-2.5 pr-4 text-slate-400">{act.summary}</td>
                  <td className="py-2.5 text-slate-500 whitespace-nowrap">
                    {new Date(act.timestamp).toLocaleTimeString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
