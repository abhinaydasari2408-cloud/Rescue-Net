"""Pydantic models for all RescueNet AI entities and API contracts."""

from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ScenarioType(str, Enum):
    SEVERE_FLOODING = "severe_flooding"
    EARTHQUAKE = "earthquake"
    CYCLONE = "cyclone"
    SUPPLY_CHAIN_DISRUPTION = "supply_chain_disruption"


class SeverityLevel(str, Enum):
    CRITICAL = "Critical"
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"


class RequestStatus(str, Enum):
    PENDING = "Pending"
    APPROVED = "Approved"
    REJECTED = "Rejected"
    ALLOCATED = "Allocated"
    FULFILLED = "Fulfilled"


class DeliveryStatus(str, Enum):
    PENDING = "Pending"
    APPROVED = "Approved"
    DISPATCHED = "Dispatched"
    IN_TRANSIT = "In Transit"
    DELIVERED = "Delivered"
    DELAYED = "Delayed"
    CANCELLED = "Cancelled"


class AlertCategory(str, Enum):
    SEVERE_WEATHER = "Severe weather"
    FLOOD_WARNING = "Flood warning"
    INFRASTRUCTURE_DAMAGE = "Infrastructure damage"
    CRITICAL_SUPPLY_SHORTAGE = "Critical supply shortage"
    BLOCKED_ROUTE = "Blocked route"
    EMERGENCY_REQUEST = "Emergency request"
    DELIVERY_DELAY = "Delivery delay"


class InventoryCreate(BaseModel):
    product_name: str = Field(..., min_length=2, max_length=120)
    category: str = Field(..., min_length=2, max_length=80)
    available_quantity: int = Field(..., ge=0)
    unit: str = Field(default="units", min_length=1, max_length=32)
    warehouse: str = Field(..., min_length=2, max_length=120)
    location: str = Field(..., min_length=2, max_length=120)
    minimum_stock_level: int = Field(..., ge=0)


class InventoryUpdate(BaseModel):
    product_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    category: Optional[str] = Field(default=None, min_length=2, max_length=80)
    available_quantity: Optional[int] = Field(default=None, ge=0)
    unit: Optional[str] = Field(default=None, min_length=1, max_length=32)
    warehouse: Optional[str] = Field(default=None, min_length=2, max_length=120)
    location: Optional[str] = Field(default=None, min_length=2, max_length=120)
    minimum_stock_level: Optional[int] = Field(default=None, ge=0)


class InventoryAllocationRequest(BaseModel):
    item_id: str
    quantity: int = Field(..., gt=0)
    request_id: Optional[str] = None
    human_approved: bool = Field(default=True)


class EmergencyRequestCreate(BaseModel):
    affected_location: str = Field(..., min_length=2, max_length=120)
    emergency_type: str = Field(..., min_length=2, max_length=80)
    required_supplies: str = Field(..., min_length=2, max_length=200)
    quantity: int = Field(..., gt=0)
    severity: SeverityLevel
    people_affected: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)


class EmergencyRequestUpdate(BaseModel):
    affected_location: Optional[str] = Field(default=None, min_length=2, max_length=120)
    emergency_type: Optional[str] = Field(default=None, min_length=2, max_length=80)
    required_supplies: Optional[str] = Field(default=None, min_length=2, max_length=200)
    quantity: Optional[int] = Field(default=None, gt=0)
    severity: Optional[SeverityLevel] = None
    people_affected: Optional[int] = Field(default=None, ge=0)
    status: Optional[RequestStatus] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class RouteOptimizeInput(BaseModel):
    starting_warehouse: str
    destination: str
    vehicle_id: Optional[str] = None
    blocked_roads: List[str] = Field(default_factory=list)
    hazard_locations: List[str] = Field(default_factory=list)


class DeliveryCreate(BaseModel):
    vehicle_id: str
    driver_name: str
    starting_point: str
    destination: str
    assigned_supplies: str
    request_id: Optional[str] = None
    route_id: Optional[str] = None
    estimated_arrival: str = "ETA ~45 mins (Simulated)"
    human_approved: bool = Field(default=True)


class DeliveryStatusUpdate(BaseModel):
    status: DeliveryStatus
    note: Optional[str] = Field(default=None, max_length=240)


class ImageAnalysisResult(BaseModel):
    analysis_id: str
    image_filename: str
    image_url: Optional[str] = None
    location: str
    selected_disaster_type: str
    detected_disaster_type: str
    damage_assessment: str
    severity_level: SeverityLevel
    identified_hazards: List[str]
    recommended_actions: List[str]
    confidence_percent: Optional[int] = None
    analysis_mode: str  # "gemini_live" or "demo_simulated"
    disclaimer: str
    timestamp: str


class SaveAnalyzedIncidentRequest(BaseModel):
    analysis_id: str
    location: str
    detected_disaster_type: str
    severity_level: SeverityLevel
    damage_assessment: str
    identified_hazards: List[str] = Field(default_factory=list)
    people_affected: Optional[int] = Field(default=None, ge=0)


class EmergencyWorkflowInput(BaseModel):
    location: str = Field(..., min_length=2, max_length=120)
    disaster_type: str = Field(..., min_length=2, max_length=80)
    description: str = Field(..., min_length=5, max_length=1000)
    people_affected: Optional[int] = Field(default=250, ge=0)
    requested_supplies: str = Field(default="Food packets, Drinking water, Medicines")
    requested_quantity: int = Field(default=150, gt=0)
    image_analysis_id: Optional[str] = None


class ApprovePlanInput(BaseModel):
    workflow_run_id: str
    approved_by: str = Field(default="Commander Aria Vance")
    confirm_dispatch: bool = Field(default=True)


class ScenarioSwitchInput(BaseModel):
    scenario: ScenarioType


class AgentRunResult(BaseModel):
    agent_id: str
    agent_name: str
    role: str
    status: str
    task: str
    summary: str
    details: Dict[str, Any] = Field(default_factory=dict)
    timestamp: str
    mode: str = "modular_python"
