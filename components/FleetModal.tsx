
import React, { useState, useEffect } from 'react';
import { Vehicle, VRPNode, LocationType } from '../types';
import { X, Truck, Plus, Trash2, Settings, Anchor, AlertCircle } from 'lucide-react';
import { AVAILABLE_SKILLS } from '../constants';

interface FleetModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicles: Vehicle[];
  setVehicles: React.Dispatch<React.SetStateAction<Vehicle[]>>;
  nodes: VRPNode[]; // Need nodes to assign start depots
}

const FleetModal: React.FC<FleetModalProps> = ({ isOpen, onClose, vehicles, setVehicles, nodes }) => {
  const [depots, setDepots] = useState<VRPNode[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    setDepots(nodes.filter(n => n.type === LocationType.DEPOT));
  }, [nodes]);

  if (!isOpen) return null;

  const handleAddVehicle = () => {
    // Allow creation even without depots, but warn visually later
    const defaultDepotId = depots.length > 0 ? depots[0].id : '';
    
    const newVehicle: Vehicle = {
      id: `v-${Date.now()}`,
      name: `Vehículo ${vehicles.length + 1}`,
      startDepotId: defaultDepotId,
      endDepotId: defaultDepotId,
      capacityWeight: 1000,
      capacityVolume: 10,
      skills: [],
      fixedCost: 10,
      costPerKm: 1,
      maxDistance: 500,
      maxStops: 15
    };
    setVehicles([...vehicles, newVehicle]);
    setEditingId(newVehicle.id);
  };

  const handleRemoveVehicle = (id: string) => {
    setVehicles(vehicles.filter(v => v.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const updateVehicle = (id: string, updates: Partial<Vehicle>) => {
    setVehicles(vehicles.map(v => v.id === id ? { ...v, ...updates } : v));
  };

  const toggleSkill = (vehicleId: string, skill: string) => {
    const v = vehicles.find(v => v.id === vehicleId);
    if (!v) return;
    const newSkills = v.skills.includes(skill) 
      ? v.skills.filter(s => s !== skill)
      : [...v.skills, skill];
    updateVehicle(vehicleId, { skills: newSkills });
  };

  return (
    <div className="fixed inset-0 z-[1300] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl h-[80vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="bg-indigo-900 text-white p-4 flex justify-between items-center">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Truck size={20} /> Gestión de Flota (Multi-Depot)
          </h2>
          <button onClick={onClose} className="hover:bg-indigo-800 p-1 rounded">
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          
          {/* Left: List */}
          <div className="w-1/3 border-r border-slate-200 bg-slate-50 flex flex-col">
             <div className="p-3 border-b border-slate-200">
                <button 
                  type="button"
                  onClick={handleAddVehicle}
                  className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm font-medium text-sm"
                >
                  <Plus size={16} /> Añadir Vehículo
                </button>
             </div>
             <div className="overflow-y-auto flex-1 p-3 space-y-2">
                {vehicles.map(v => {
                   const hasDepot = v.startDepotId && depots.find(d => d.id === v.startDepotId);
                   return (
                    <div 
                      key={v.id}
                      onClick={() => setEditingId(v.id)}
                      className={`p-3 rounded-lg border cursor-pointer transition-all group ${editingId === v.id ? 'bg-white border-indigo-500 shadow-md ring-1 ring-indigo-500' : 'bg-white border-slate-200 hover:border-indigo-300'}`}
                    >
                       <div className="flex justify-between items-center mb-1">
                          <span className="font-bold text-slate-800 text-sm truncate max-w-[150px]">{v.name}</span>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleRemoveVehicle(v.id); }}
                            className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 size={14} />
                          </button>
                       </div>
                       
                       <div className={`text-xs flex items-center gap-1 ${hasDepot ? 'text-slate-500' : 'text-red-500 font-medium'}`}>
                          {hasDepot ? <Anchor size={12} /> : <AlertCircle size={12} />}
                          {hasDepot 
                            ? (depots.find(d => d.id === v.startDepotId)?.name || 'Depósito') 
                            : 'Sin Asignar (Error)'}
                       </div>

                       <div className="mt-2 flex flex-wrap gap-1">
                          {v.skills.map(s => (
                            <span key={s} className="text-[10px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded border border-indigo-100">{s}</span>
                          ))}
                       </div>
                    </div>
                   );
                })}
                {vehicles.length === 0 && (
                  <div className="text-center text-slate-400 text-sm py-8 px-4">
                    No hay vehículos configurados. Añade uno para comenzar.
                  </div>
                )}
             </div>
          </div>

          {/* Right: Details */}
          <div className="w-2/3 overflow-y-auto p-6 bg-white">
             {editingId ? (
               (() => {
                 const v = vehicles.find(veh => veh.id === editingId);
                 if (!v) return null;
                 return (
                   <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                          <label className="block text-sm font-medium text-slate-700 mb-1">Nombre del Vehículo</label>
                          <input 
                            type="text" 
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={v.name}
                            onChange={(e) => updateVehicle(v.id, { name: e.target.value })}
                          />
                        </div>

                        <div className="col-span-2">
                          <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-2">
                            <Anchor size={16} className="text-indigo-600"/> Depósito de Salida & Llegada
                          </label>
                          
                          <select 
                            className={`w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none ${!v.startDepotId ? 'border-red-300 bg-red-50' : 'border-slate-300'}`}
                            value={v.startDepotId}
                            onChange={(e) => updateVehicle(v.id, { startDepotId: e.target.value, endDepotId: e.target.value })}
                          >
                             <option value="">-- Seleccionar Depósito --</option>
                             {depots.map(d => (
                               <option key={d.id} value={d.id}>{d.name || `Depósito (${d.id})`}</option>
                             ))}
                          </select>
                          {!v.startDepotId && (
                             <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                               <AlertCircle size={12} /> Es obligatorio asignar un depósito para optimizar.
                             </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Capacidad (Peso/Kg)</label>
                          <input 
                            type="number" 
                            min="0"
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={v.capacityWeight}
                            onChange={(e) => updateVehicle(v.id, { capacityWeight: Number(e.target.value) })}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Capacidad (Vol/m³)</label>
                          <input 
                            type="number" 
                            min="0"
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={v.capacityVolume}
                            onChange={(e) => updateVehicle(v.id, { capacityVolume: Number(e.target.value) })}
                          />
                        </div>
                        
                        <div>
                           <label className="block text-sm font-medium text-slate-700 mb-1">Costo Fijo (por Viaje)</label>
                           <input 
                            type="number" 
                            min="0"
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={v.fixedCost}
                            onChange={(e) => updateVehicle(v.id, { fixedCost: Number(e.target.value) })}
                          />
                        </div>
                         <div>
                           <label className="block text-sm font-medium text-slate-700 mb-1">Costo Variable (por Km)</label>
                           <input 
                            type="number" 
                            min="0"
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={v.costPerKm}
                            onChange={(e) => updateVehicle(v.id, { costPerKm: Number(e.target.value) })}
                          />
                        </div>

                      </div>

                      <div>
                         <label className="block text-sm font-medium text-slate-700 mb-2">Habilidades del Vehículo</label>
                         <div className="flex flex-wrap gap-2">
                            {AVAILABLE_SKILLS.map(skill => (
                              <button
                                key={skill}
                                onClick={() => toggleSkill(v.id, skill)}
                                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                                  v.skills.includes(skill)
                                    ? 'bg-indigo-100 border-indigo-500 text-indigo-900'
                                    : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                                }`}
                              >
                                {skill}
                              </button>
                            ))}
                         </div>
                         <p className="text-[10px] text-slate-400 mt-2">
                           Este vehículo podrá atender órdenes que requieran estas habilidades especiales.
                         </p>
                      </div>
                   </div>
                 );
               })()
             ) : (
               <div className="h-full flex flex-col items-center justify-center text-slate-400">
                  <Settings size={48} className="mb-4 text-slate-200" />
                  <p>Selecciona o añade un vehículo para editar.</p>
               </div>
             )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default FleetModal;
