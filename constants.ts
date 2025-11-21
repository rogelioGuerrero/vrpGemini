
import { FleetConfig, VRPNode, Vehicle, LocationType } from './types';

export const DEFAULT_FLEET_CONFIG: FleetConfig = {
  preferDirectRoutes: false
};

export const DEFAULT_CENTER = { lat: 40.4168, lng: -3.7038 }; // Madrid

export const COLORS = [
  '#ef4444', // Red
  '#3b82f6', // Blue
  '#22c55e', // Green
  '#eab308', // Yellow
  '#a855f7', // Purple
  '#ec4899', // Pink
  '#f97316', // Orange
  '#06b6d4', // Cyan
];

export const AVAILABLE_SKILLS = [
  "Refrigerado", 
  "Congelado", 
  "Express", 
  "Carga Pesada", 
  "Técnico", 
  "Montacargas",
  "Nocturno"
];

export const PRIORITY_LEVELS = [
  { value: "low", label: "Baja (Relleno)", color: "bg-slate-100 text-slate-600" },
  { value: "medium", label: "Media (Estándar)", color: "bg-blue-50 text-blue-700" },
  { value: "high", label: "Alta (Importante)", color: "bg-amber-50 text-amber-700" },
  { value: "critical", label: "Crítica (Mandatorio)", color: "bg-red-50 text-red-700" }
];

export const MOCK_NODES: VRPNode[] = [];
export const MOCK_VEHICLES: Vehicle[] = [];
