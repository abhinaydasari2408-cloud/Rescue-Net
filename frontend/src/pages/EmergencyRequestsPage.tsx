import React, { useEffect, useState } from 'react';
import { ArrowUpDown, Check, ClipboardPlus, Eye, Trash2, X } from 'lucide-react';
import { api } from '../services/api';
import type { EmergencyRequestItem } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';

export const EmergencyRequestsPage: React.FC<{ onRequestsChanged: () => void }> = ({
  onRequestsChanged,
}) => {
  const [items, setItems] = useState<EmergencyRequestItem[]>([]);
  const [severityFilter, setSeverityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedReq, setSelectedReq] = useState<EmergencyRequestItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EmergencyRequestItem | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [form, setForm] = useState({
    affected_location: 'Rivergate North',
    emergency_type: 'Flood',
    required_supplies: 'Drinking water, Food packets',
    quantity: 300,
    severity: 'High',
    people_affected: 800,
    notes: '',
  });

  const loadRequests = async () => {
    const res = await api.getRequests(severityFilter, statusFilter);
    setItems(res.items);
  };

  useEffect(() => {
    loadRequests().catch(console.error);
  }, [severityFilter, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createRequest(form);
    setShowCreate(false);
    await loadRequests();
    onRequestsChanged();
  };

  const handlePrioritize = async () => {
    await api.prioritizeRequests();
    await loadRequests();
  };

  const handleStatusChange = async (id: string, status: string) => {
    await api.updateRequestStatus(id, status);
    await loadRequests();
    onRequestsChanged();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.deleteRequest(deleteTarget.request_id);
    setDeleteTarget(null);
    await loadRequests();
    onRequestsChanged();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Emergency Requests Management</h1>
          <p className="text-xs text-slate-400">
            Create, prioritize, approve, reject, and allocate relief requests using severity and population urgency.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrioritize}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0B1221] hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-cyan-300"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            Recalculate Priority
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-xs font-semibold text-white"
          >
            <ClipboardPlus className="h-4 w-4" />
            Create Request
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-[#0B1221] px-3 py-2 text-xs text-white"
        >
          <option value="All">All Severities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-[#0B1221] px-3 py-2 text-xs text-white"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Allocated">Allocated</option>
          <option value="Fulfilled">Fulfilled</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-800 bg-[#0B1221] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#111A2E] border-b border-slate-800 text-slate-400">
              <tr>
                <th className="py-3 px-4">Request ID</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Required Supplies</th>
                <th className="py-3 px-4">Qty / People</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {items.map((req) => (
                <tr key={req.request_id} className="hover:bg-slate-800/30">
                  <td className="py-3 px-4 font-mono text-cyan-300">{req.request_id}</td>
                  <td className="py-3 px-4 font-semibold text-white">{req.affected_location}</td>
                  <td className="py-3 px-4 text-slate-300">{req.emergency_type}</td>
                  <td className="py-3 px-4 text-slate-300 max-w-xs truncate">
                    {req.required_supplies}
                  </td>
                  <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                    {req.quantity} units • {req.people_affected ?? 'Unknown'} ppl
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-white">
                    {req.priority_score}/100
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge value={req.severity} />
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge value={req.status} />
                  </td>
                  <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      onClick={() => setSelectedReq(req)}
                      className="inline-flex items-center rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:text-white"
                      title="View details"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    {req.status === 'Pending' && (
                      <>
                        <button
                          onClick={() => handleStatusChange(req.request_id, 'Approved')}
                          className="inline-flex items-center rounded-lg bg-emerald-600/20 border border-emerald-500/40 p-1.5 text-emerald-300 hover:bg-emerald-600/30"
                          title="Approve"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleStatusChange(req.request_id, 'Rejected')}
                          className="inline-flex items-center rounded-lg bg-rose-600/20 border border-rose-500/40 p-1.5 text-rose-300 hover:bg-rose-600/30"
                          title="Reject"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    {req.status === 'Approved' && (
                      <button
                        onClick={() => handleStatusChange(req.request_id, 'Allocated')}
                        className="rounded-lg bg-cyan-600/20 border border-cyan-500/40 px-2 py-1 text-[11px] font-semibold text-cyan-300"
                      >
                        Assign Resources
                      </button>
                    )}
                    <button
                      onClick={() => setDeleteTarget(req)}
                      className="inline-flex items-center rounded-lg border border-red-500/30 p-1.5 text-red-400 hover:bg-red-500/10"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Request Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0F172A] p-6 space-y-3"
          >
            <h3 className="text-base font-bold text-white">Create Emergency Request</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Affected Location</label>
                <input
                  required
                  value={form.affected_location}
                  onChange={(e) => setForm({ ...form, affected_location: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Emergency Type</label>
                <input
                  required
                  value={form.emergency_type}
                  onChange={(e) => setForm({ ...form, emergency_type: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div className="text-xs">
              <label className="block text-slate-400 mb-1">Required Supplies</label>
              <input
                required
                value={form.required_supplies}
                onChange={(e) => setForm({ ...form, required_supplies: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Quantity</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Severity</label>
                <select
                  value={form.severity}
                  onChange={(e) => setForm({ ...form, severity: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">People Affected</label>
                <input
                  type="number"
                  min={0}
                  value={form.people_affected}
                  onChange={(e) => setForm({ ...form, people_affected: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div className="text-xs">
              <label className="block text-slate-400 mb-1">Notes</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-xs font-semibold text-white"
              >
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Details Modal */}
      {selectedReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0F172A] p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white font-mono">
                {selectedReq.request_id}
              </h3>
              <StatusBadge value={selectedReq.severity} />
            </div>
            <p className="text-slate-300">
              <strong>Location:</strong> {selectedReq.affected_location}
            </p>
            <p className="text-slate-300">
              <strong>Supplies:</strong> {selectedReq.required_supplies} ({selectedReq.quantity}{' '}
              units)
            </p>
            <p className="text-slate-300">
              <strong>People Affected:</strong> {selectedReq.people_affected ?? 'Not reported'}
            </p>
            <p className="text-slate-300">
              <strong>Priority Score:</strong> {selectedReq.priority_score}/100
            </p>
            <p className="text-slate-400">{selectedReq.notes || 'No extra field notes.'}</p>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedReq(null)}
                className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-medium text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Emergency Request?"
        description={`Delete request ${deleteTarget?.request_id} for ${deleteTarget?.affected_location}?`}
        confirmLabel="Delete Request"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
