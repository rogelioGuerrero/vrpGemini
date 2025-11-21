
export enum LocationType {
  DEPOT = 'DEPOT',
  CUSTOMER = 'CUSTOMER'
}

export interface Coordinate {
  lat: number;
  lng: number;
}

export interface VRPNode {
  id: string;
  type: LocationType;
  position: Coordinate;
  
  // Constraints
  timeWindow: {
    start: number;
    end: number;
  };
  
  // Load dimensions
  demandWeight: number; // e.g., kg
  demandVolume: number; // e.g., m3
  
  // Skills
  requiredSkills: string[]; // e.g., ["freezer", "technician"]
  
  // Operations
  serviceDuration: number; // minutes
  priority: string; // "low", "medium", "high", "critical"

  name?: string;
  contactInfo?: string; // Phone or notes
  addressText?: string; // Raw address provided by user
}

export interface PendingOrder {
  id: string;
  createdAt: number;
  name: string;
  contactInfo: string;
  addressText: string;
  timeWindow: {
    start: number;
    end: number;
  };
  demandWeight: number;
  demandVolume: number;
  requiredSkills: string[];
  priority: string;
  serviceDuration: number;
  
  // GPS data from customer
  suggestedPosition?: Coordinate; 
}

export interface Vehicle {
  id: string;
  name: string;
  startDepotId: string; // Must match a Node ID of type DEPOT
  endDepotId: string;   // Usually same as start
  
  // Capacities
  capacityWeight: number;
  capacityVolume: number;
  
  // Capabilities
  skills: string[];
  
  // Costs
  fixedCost: number;
  costPerKm: number;
  
  // Constraints
  maxDistance: number;
  maxStops: number;
}

// Legacy config wrapper, mainly for UI defaults
export interface FleetConfig {
  preferDirectRoutes: boolean;
}

export interface RouteStep {
  nodeId: string;
  arrivalTime: number;
  loadWeightOnArrival: number;
  loadVolumeOnArrival: number;
}

export interface Route {
  vehicleId: string; 
  steps: RouteStep[];
  totalDistance: number;
  totalLoad: number; // Generic load for visualization
  cost: number;
  color: string;
  geometry?: [number, number][];
}

export interface VRPSolution {
  routes: Route[];
  totalDistance: number;
  totalCost: number;
  totalUnassigned: number;
  status: string;
}

export interface SiteConfig {
  orsApiKey: string;
  useOrsForMatrix: boolean;
  useOrsForPolylines: boolean;
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  orsApiKey: '5b3ce3597851110001cf62488866269677b74b768328460e28da67ea',
  useOrsForMatrix: false,
  useOrsForPolylines: false
};

export interface OptimizationRecord {
  id: string;
  timestamp: number;
  name: string;
  nodes: VRPNode[];
  vehicles: Vehicle[]; 
  solution: VRPSolution;
  summary: {
    totalDistance: number;
    totalCost: number;
    vehicleCount: number;
    customerCount: number;
    unassigned: number;
  };
}
