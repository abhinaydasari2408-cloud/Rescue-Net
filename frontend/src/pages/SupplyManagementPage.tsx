import React, { useEffect, useState } from 'react';
import { AlertTriangle, Box, Edit3, PackagePlus, Search, Trash2, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import type { InventoryItem, SupplierItem, WarehouseItem } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';

const CATEGORIES = [
  'All',
  'Food packets',
  'Drinking water',
  'Medicines',
  'First-aid kits',
  'Blankets',
  'Rescue equipment',
  'Medical supplies',
];

export const SupplyManagementPage: React.FC<{ onInventoryChanged: () => void }> = ({
  onInventoryChanged,
}) => {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseItem[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState('');

  // Add/Edit modal state
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [formState, setFormState] = useState({
    product_name: '',
    category: 'Food packets',
    available_quantity: 100,
    unit: 'units',
    warehouse: 'Central Depot',
    location: 'West Zone',
    minimum_stock_level: 50,
  });

  // Allocate & Delete state
  const [allocItem, setAllocItem] = useState<InventoryItem | null>(null);
  const [allocQty, setAllocQty] = useState(50);
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);

  const loadInventory = async () => {
    const res = await api.getInventory(category, search);
    setItems(res.items);
    setWarehouses(res.warehouses);
    setSuppliers(res.suppliers);
    setLowStockCount(res.low_stock_count);
  };

  useEffect(() => {
    loadInventory().catch(console.error);
  }, [category, search]);

  const openAddModal = () => {
    setEditingItem(null);
    setFormState({
      product_name: '',
      category: 'Food packets',
      available_quantity: 100,
      unit: 'packs',
      warehouse: 'Central Depot',
      location: 'West Zone',
      minimum_stock_level: 50,
    });
    setShowForm(true);
  };

  const openEditModal = (item: InventoryItem) => {
    setEditingItem(item);
    setFormState({
      product_name: item.product_name,
      category: item.category,
      available_quantity: item.available_quantity,
      unit: item.unit,
      warehouse: item.warehouse,
      location: item.location,
      minimum_stock_level: item.minimum_stock_level,
    });
    setShowForm(true);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingItem) {
      const res = await api.updateInventory(editingItem.id, formState);
      setFeedback(res.message);
    } else {
      const res = await api.addInventory(formState);
      setFeedback(res.message);
    }
    setShowForm(false);
    await loadInventory();
    onInventoryChanged();
  };

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocItem) return;
    const res = await api.allocateInventory(allocItem.id, allocQty);
    setFeedback(res.message);
    setAllocItem(null);
    await loadInventory();
    onInventoryChanged();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await api.deleteInventory(deleteTarget.id);
    setFeedback(res.message);
    setDeleteTarget(null);
    await loadInventory();
    onInventoryChanged();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Supply & Inventory Management</h1>
          <p className="text-xs text-slate-400">
            Track emergency relief stock across sample regional warehouses, manage suppliers, and approve allocations.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-sm font-semibold text-white"
        >
          <PackagePlus className="h-4 w-4" />
          Add Inventory Item
        </button>
      </div>

      {lowStockCount > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-orange-500/40 bg-orange-500/10 px-4 py-2.5 text-xs text-orange-200">
          <AlertTriangle className="h-4 w-4 text-orange-400 shrink-0" />
          <span>
            <strong>Low-Stock Alert:</strong> {lowStockCount} inventory item(s) are at or below minimum stock threshold.
          </span>
        </div>
      )}

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {feedback}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search supply or warehouse..."
            className="w-full rounded-xl border border-slate-700 bg-[#0B1221] pl-9 pr-3 py-2 text-sm text-white"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition ${
                category === cat
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  : 'bg-[#0B1221] text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Inventory Table */}
      <div className="rounded-2xl border border-slate-800 bg-[#0B1221] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#111A2E] border-b border-slate-800 text-slate-400">
              <tr>
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Available Qty</th>
                <th className="py-3 px-4">Min Level</th>
                <th className="py-3 px-4">Warehouse / Location</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/30">
                  <td className="py-3 px-4 font-semibold text-white">{item.product_name}</td>
                  <td className="py-3 px-4 text-slate-300">{item.category}</td>
                  <td className="py-3 px-4 font-mono text-cyan-300">
                    {item.available_quantity} {item.unit}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-400">
                    {item.minimum_stock_level} {item.unit}
                  </td>
                  <td className="py-3 px-4 text-slate-300">
                    {item.warehouse} ({item.location})
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge value={item.availability_status} />
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      onClick={() => {
                        setAllocItem(item);
                        setAllocQty(Math.min(50, item.available_quantity || 1));
                      }}
                      className="rounded-lg bg-blue-600/20 border border-blue-500/40 px-2.5 py-1 text-[11px] font-semibold text-blue-300 hover:bg-blue-600/30"
                    >
                      Allocate
                    </button>
                    <button
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:text-white"
                      title="Edit"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(item)}
                      className="inline-flex items-center rounded-lg border border-red-500/30 p-1.5 text-red-400 hover:bg-red-500/10"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No inventory items match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Warehouses & Suppliers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <Box className="h-4 w-4 text-blue-400" /> Sample Regional Warehouses
          </h3>
          <div className="space-y-2.5">
            {warehouses.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#111A2E]/70 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <div className="font-semibold text-white">{w.name}</div>
                  <div className="text-slate-400">
                    {w.location} • Capacity utilized: {w.capacity_pct}%
                  </div>
                </div>
                <StatusBadge value={w.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0B1221] p-5">
          <h3 className="text-sm font-semibold text-white mb-3">Sample Relief Suppliers</h3>
          <div className="space-y-2.5">
            {suppliers.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#111A2E]/70 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <div className="font-semibold text-white">{s.name}</div>
                  <div className="text-slate-400">
                    {s.specialty} • Lead time ~{s.lead_time_hrs}h
                  </div>
                </div>
                <span className="rounded-full bg-cyan-500/15 border border-cyan-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleSaveForm}
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0F172A] p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-white">
              {editingItem ? 'Edit Inventory Item' : 'Add Inventory Item'}
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Product Name</label>
                <input
                  required
                  value={formState.product_name}
                  onChange={(e) => setFormState({ ...formState, product_name: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Category</label>
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Unit</label>
                  <input
                    required
                    value={formState.unit}
                    onChange={(e) => setFormState({ ...formState, unit: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Available Quantity</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formState.available_quantity}
                    onChange={(e) =>
                      setFormState({ ...formState, available_quantity: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Min Stock Level</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formState.minimum_stock_level}
                    onChange={(e) =>
                      setFormState({ ...formState, minimum_stock_level: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Warehouse</label>
                  <input
                    required
                    value={formState.warehouse}
                    onChange={(e) => setFormState({ ...formState, warehouse: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Location</label>
                  <input
                    required
                    value={formState.location}
                    onChange={(e) => setFormState({ ...formState, location: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-xs font-semibold text-white"
              >
                Save Item
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Allocate Modal */}
      {allocItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleAllocate}
            className="w-full max-w-sm rounded-2xl border border-slate-700 bg-[#0F172A] p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-white">Approve Supply Allocation</h3>
            <p className="text-xs text-slate-400">
              Item: <strong className="text-white">{allocItem.product_name}</strong> (Available:{' '}
              {allocItem.available_quantity} {allocItem.unit})
            </p>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Quantity to Allocate</label>
              <input
                type="number"
                min={1}
                max={allocItem.available_quantity}
                value={allocQty}
                onChange={(e) => setAllocQty(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-700 bg-[#111A2E] px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAllocItem(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white"
              >
                Confirm Allocation
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Inventory Item?"
        description={`Are you sure you want to remove "${deleteTarget?.product_name}" from ${deleteTarget?.warehouse}?`}
        confirmLabel="Delete Item"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
