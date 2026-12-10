import type {
  AgentActivity,
  AgentRosterItem,
  AlertItem,
  DashboardOverview,
  DeliveryItem,
  EmergencyRequestItem,
  ImageAnalysisResult,
  InventoryItem,
  MapDataResponse,
  ReportsSummary,
  RouteOptimizeResponse,
  ScenarioId,
  ScenarioMeta,
  SupplierItem,
  SystemSettingsStatus,
  VehicleItem,
  WarehouseItem,
  WorkflowPlanResponse,
} from '../types';

export const API_BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/+$/, '');

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      ...(options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...options?.headers,
    },
    ...options,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) {
        message = typeof err.detail === 'string' ? err.detail : JSON.stringify(err.detail);
      }
    } catch {
      // ignore parse failure
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  // Dashboard & Scenarios
  getScenarios: () =>
    request<{ active_scenario: ScenarioId; scenarios: ScenarioMeta[] }>('/scenarios'),
  switchScenario: (scenario: ScenarioId) =>
    request<{ message: string; active_scenario: ScenarioId }>('/scenarios/switch', {
      method: 'POST',
      body: JSON.stringify({ scenario }),
    }),
  loadDemoScenario: () =>
    request<{ message: string; active_scenario: ScenarioId; scenario_meta: ScenarioMeta }>(
      '/scenarios/load-demo',
      { method: 'POST' },
    ),
  getDashboardOverview: () => request<DashboardOverview>('/dashboard/overview'),
  getMapData: () => request<MapDataResponse>('/map/data'),

  // Image Intelligence
  analyzeImage: (file: File, location: string, disasterType: string) => {
    const form = new FormData();
    form.append('file', file);
    form.append('location', location);
    form.append('disaster_type', disasterType);
    return request<ImageAnalysisResult>('/images/analyze', { method: 'POST', body: form });
  },
  saveAnalyzedIncident: (payload: {
    analysis_id: string;
    location: string;
    detected_disaster_type: string;
    severity_level: string;
    damage_assessment: string;
    identified_hazards: string[];
    people_affected?: number;
  }) =>
    request<{ message: string }>('/images/save-incident', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getImageHistory: () => request<{ items: ImageAnalysisResult[] }>('/images/history'),

  // AI Agents & Workflow
  getAgents: () =>
    request<{
      agents: AgentRosterItem[];
      adk_integration: Record<string, unknown>;
      adk_topology: Array<{ id: string; name: string; type: string }>;
    }>('/agents'),
  getAgentActivities: () => request<{ activities: AgentActivity[] }>('/agents/activities'),
  runEmergencyWorkflow: (payload: {
    location: string;
    disaster_type: string;
    description: string;
    people_affected?: number;
    requested_supplies?: string;
    requested_quantity?: number;
    image_analysis_id?: string;
  }) =>
    request<WorkflowPlanResponse>('/workflow/run-emergency-response', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  approveWorkflowPlan: (workflowRunId: string) =>
    request<{ message: string; plan: WorkflowPlanResponse; delivery: DeliveryItem }>(
      '/workflow/approve-plan',
      {
        method: 'POST',
        body: JSON.stringify({ workflow_run_id: workflowRunId, confirm_dispatch: true }),
      },
    ),
  getWorkflowPlans: () => request<{ plans: WorkflowPlanResponse[] }>('/workflow/plans'),

  // Inventory
  getInventory: (category?: string, search?: string) => {
    const params = new URLSearchParams();
    if (category && category !== 'All') params.set('category', category);
    if (search) params.set('search', search);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request<{
      items: InventoryItem[];
      warehouses: WarehouseItem[];
      suppliers: SupplierItem[];
      low_stock_count: number;
    }>(`/inventory${qs}`);
  },
  addInventory: (payload: Omit<InventoryItem, 'id' | 'availability_status'>) =>
    request<{ message: string; item: InventoryItem }>('/inventory', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateInventory: (id: string, payload: Partial<InventoryItem>) =>
    request<{ message: string; item: InventoryItem }>(`/inventory/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteInventory: (id: string) =>
    request<{ message: string }>(`/inventory/${id}`, { method: 'DELETE' }),
  allocateInventory: (itemId: string, quantity: number, requestId?: string) =>
    request<{ message: string; item: InventoryItem }>('/inventory/allocate', {
      method: 'POST',
      body: JSON.stringify({
        item_id: itemId,
        quantity,
        request_id: requestId,
        human_approved: true,
      }),
    }),

  // Emergency Requests
  getRequests: (severity?: string, status?: string) => {
    const params = new URLSearchParams();
    if (severity && severity !== 'All') params.set('severity', severity);
    if (status && status !== 'All') params.set('status', status);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request<{ items: EmergencyRequestItem[] }>(`/requests${qs}`);
  },
  createRequest: (payload: {
    affected_location: string;
    emergency_type: string;
    required_supplies: string;
    quantity: number;
    severity: string;
    people_affected?: number;
    notes?: string;
  }) =>
    request<{ message: string; item: EmergencyRequestItem }>('/requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateRequest: (id: string, payload: Partial<EmergencyRequestItem>) =>
    request<{ message: string; item: EmergencyRequestItem }>(`/requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  prioritizeRequests: () =>
    request<{ message: string; items: EmergencyRequestItem[] }>('/requests/prioritize', {
      method: 'POST',
    }),
  updateRequestStatus: (id: string, newStatus: string) =>
    request<{ message: string; item: EmergencyRequestItem }>(
      `/requests/${id}/status?new_status=${encodeURIComponent(newStatus)}`,
      { method: 'POST' },
    ),
  deleteRequest: (id: string) =>
    request<{ message: string }>(`/requests/${id}`, { method: 'DELETE' }),

  // Routing
  getRoutingOptions: () =>
    request<{
      warehouses: string[];
      destinations: string[];
      roads: string[];
      active_blocked_roads: string[];
      vehicles: VehicleItem[];
    }>('/routes/nodes'),
  optimizeRoute: (payload: {
    starting_warehouse: string;
    destination: string;
    vehicle_id?: string;
    blocked_roads: string[];
    hazard_locations: string[];
  }) =>
    request<RouteOptimizeResponse>('/routes/optimize', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Deliveries
  getDeliveries: () =>
    request<{ items: DeliveryItem[]; vehicles: VehicleItem[]; simulated_notice: string }>(
      '/deliveries',
    ),
  createDelivery: (payload: {
    vehicle_id: string;
    driver_name: string;
    starting_point: string;
    destination: string;
    assigned_supplies: string;
    request_id?: string;
    route_id?: string;
    estimated_arrival?: string;
  }) =>
    request<{ message: string; item: DeliveryItem }>('/deliveries', {
      method: 'POST',
      body: JSON.stringify({ ...payload, human_approved: true }),
    }),
  updateDeliveryStatus: (deliveryId: string, status: string, note?: string) =>
    request<{ message: string; item: DeliveryItem }>(`/deliveries/${deliveryId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    }),

  // Alerts
  getAlerts: (category?: string, severity?: string, onlyUnread?: boolean) => {
    const params = new URLSearchParams();
    if (category && category !== 'All') params.set('category', category);
    if (severity && severity !== 'All') params.set('severity', severity);
    if (onlyUnread) params.set('only_unread', 'true');
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request<{ items: AlertItem[]; unread_count: number }>(`/alerts${qs}`);
  },
  markAlertRead: (alertId: string) =>
    request<{ message: string; item: AlertItem }>(`/alerts/${alertId}/read`, { method: 'PATCH' }),
  resolveAlert: (alertId: string) =>
    request<{ message: string; item: AlertItem }>(`/alerts/${alertId}/resolve`, {
      method: 'PATCH',
    }),

  // Reports & Settings
  getReportsSummary: (startDate?: string, endDate?: string) => {
    const params = new URLSearchParams();
    if (startDate) params.set('start_date', startDate);
    if (endDate) params.set('end_date', endDate);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request<ReportsSummary>(`/reports/summary${qs}`);
  },
  getExportCsvUrl: () => `${API_BASE}/reports/export-csv`,
  getSettingsStatus: () => request<SystemSettingsStatus>('/settings/status'),
};
