export type ScenarioId =
  | 'severe_flooding'
  | 'earthquake'
  | 'cyclone'
  | 'supply_chain_disruption';

export type SeverityLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export type NavPageId =
  | 'overview'
  | 'map'
  | 'image-intelligence'
  | 'agents'
  | 'supply'
  | 'requests'
  | 'routes'
  | 'deliveries'
  | 'alerts'
  | 'reports'
  | 'settings';

export interface ScenarioMeta {
  id: ScenarioId;
  label: string;
  region: string;
  weather_summary: string;
  weather_risk: string;
  summary: string;
}

export interface DashboardOverview {
  scenario: ScenarioMeta;
  data_notice: string;
  kpis: {
    total_active_emergencies: number;
    affected_locations: number;
    critical_emergency_requests: number;
    available_relief_supplies: number;
    active_delivery_vehicles: number;
    completed_deliveries: number;
    pending_deliveries: number;
    ai_agents_online: number;
  };
  charts: {
    severity_distribution: Array<{ name: string; count: number }>;
    supply_availability: Array<{ category: string; available: number; minimum: number }>;
    delivery_status: Array<{ status: string; count: number }>;
  };
  recent_alerts: AlertItem[];
  recent_agent_activities: AgentActivity[];
  active_deliveries: DeliveryItem[];
  priority_requests: EmergencyRequestItem[];
}

export interface MapMarker {
  id: string;
  name: string;
  category:
    | 'affected_area'
    | 'shelter'
    | 'hospital'
    | 'warehouse'
    | 'supply_center'
    | 'vehicle'
    | 'blocked_road'
    | 'active_emergency';
  lat: number;
  lng: number;
  severity: string;
  details: Record<string, unknown>;
}

export interface MapDataResponse {
  scenario: ScenarioMeta;
  center: [number, number];
  simulated_notice: string;
  markers: MapMarker[];
  routes: Array<{
    delivery_id: string;
    vehicle_id: string;
    status: string;
    coordinates: [number, number][];
  }>;
  road_segments: Array<{
    road_name: string;
    from_coord: [number, number];
    to_coord: [number, number];
    blocked: boolean;
  }>;
}

export interface ImageAnalysisResult {
  analysis_id: string;
  image_filename: string;
  image_url?: string;
  location: string;
  selected_disaster_type: string;
  detected_disaster_type: string;
  damage_assessment: string;
  severity_level: SeverityLevel;
  identified_hazards: string[];
  recommended_actions: string[];
  confidence_percent: number | null;
  analysis_mode: 'gemini_live' | 'demo_simulated';
  disclaimer: string;
  timestamp: string;
}

export interface AgentRosterItem {
  agent_id: string;
  name: string;
  role: string;
  status: string;
  current_task: string;
  last_activity: string | null;
  output_summary: string;
  history_count: number;
}

export interface AgentActivity {
  activity_id: string;
  agent_id: string;
  agent_name: string;
  role: string;
  task: string;
  summary: string;
  status: string;
  timestamp: string;
}

export interface WorkflowStepResult {
  agent_id: string;
  agent_name: string;
  role: string;
  status: string;
  task: string;
  summary: string;
  details: Record<string, unknown>;
  timestamp: string;
  mode: string;
}

export interface WorkflowPlanResponse {
  workflow_run_id: string;
  created_at: string;
  status: string;
  request_id: string;
  priority_score: number;
  priority_level: string;
  conflicts_resolved: string[];
  matched_allocations: Array<{
    item_id: string;
    product_name: string;
    category: string;
    warehouse: string;
    available_quantity: number;
    proposed_allocation: number;
    unit: string;
  }>;
  route_plan: RouteOptimizeResponse;
  dispatch_plan: {
    vehicle_id: string;
    vehicle_type: string;
    driver_name: string;
    starting_point: string;
    destination: string;
    assigned_supplies: string;
    route_nodes: string[];
    estimated_arrival: string;
    requires_human_approval: boolean;
  };
  steps: WorkflowStepResult[];
  safety_notice: string;
  approved_by?: string;
  created_delivery_id?: string;
}

export interface InventoryItem {
  id: string;
  product_name: string;
  category: string;
  available_quantity: number;
  unit: string;
  warehouse: string;
  location: string;
  minimum_stock_level: number;
  availability_status: 'In Stock' | 'Low Stock' | 'Out of Stock';
}

export interface WarehouseItem {
  id: string;
  name: string;
  location: string;
  lat: number;
  lng: number;
  capacity_pct: number;
  status: string;
}

export interface SupplierItem {
  id: string;
  name: string;
  specialty: string;
  lead_time_hrs: number;
  status: string;
}

export interface EmergencyRequestItem {
  request_id: string;
  affected_location: string;
  emergency_type: string;
  required_supplies: string;
  quantity: number;
  severity: SeverityLevel;
  people_affected?: number | null;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Allocated' | 'Fulfilled';
  priority_score: number;
  timestamp: string;
  notes?: string;
}

export interface RoutePathDetail {
  nodes: string[];
  roads: string[];
  distance_km: number;
  effective_cost: number;
  touches_hazard: boolean;
  estimated_duration_mins: number;
  coordinates: Array<{ name: string; lat: number; lng: number }>;
}

export interface RouteOptimizeResponse {
  found: boolean;
  route_id?: string;
  starting_warehouse: string;
  destination: string;
  vehicle_id?: string | null;
  recommended_route: RoutePathDetail | null;
  alternative_route: RoutePathDetail | null;
  estimated_distance_km?: number;
  estimated_duration_mins?: number;
  risk_level: string;
  avoided_blocked_roads?: string[];
  routing_mode: string;
  safety_notice: string;
}

export interface VehicleItem {
  vehicle_id: string;
  type: string;
  driver_name: string;
  base: string;
  lat: number;
  lng: number;
  status: string;
  capacity_units: number;
}

export interface DeliveryItem {
  delivery_id: string;
  vehicle_id: string;
  driver_name: string;
  starting_point: string;
  destination: string;
  assigned_supplies: string;
  status:
    | 'Pending'
    | 'Approved'
    | 'Dispatched'
    | 'In Transit'
    | 'Delivered'
    | 'Delayed'
    | 'Cancelled';
  estimated_arrival: string;
  completion_time: string | null;
  created_at: string;
  route_path: string[];
  history: Array<{ status: string; timestamp: string; note: string }>;
}

export interface AlertItem {
  alert_id: string;
  category: string;
  severity: string;
  location: string;
  description: string;
  timestamp: string;
  read: boolean;
  resolved: boolean;
}

export interface ReportsSummary {
  data_label: string;
  metrics: {
    total_requests: number;
    total_supplies_allocated: number;
    delivery_completion_rate_pct: number;
    average_response_time_mins: number | null;
    total_agent_actions: number;
  };
  severity_distribution: Array<{ severity: string; count: number }>;
  warehouse_analysis: Array<{ warehouse: string; total_units: number }>;
  agent_statistics: Array<{ agent: string; actions: number }>;
}

export interface SystemSettingsStatus {
  app_name: string;
  environment: string;
  integrations: {
    gemini_vision: { configured: boolean; mode: string; model: string };
    google_adk: { configured: boolean; mode: string; adk_package_installed: boolean };
    database: { configured: boolean; mode: string };
    weather_api: { configured: boolean; mode: string };
    maps_routing: { configured: boolean; mode: string };
  };
  safety_policy: {
    human_approval_required_for_dispatch: boolean;
    auto_external_orders: boolean;
  };
}
