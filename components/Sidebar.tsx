
import React, { useState, useEffect } from 'react';
import { VRPNode, FleetConfig, LocationType, VRPSolution, SiteConfig } from '../types';
import { Truck, Package, Clock, Trash2, Play, Loader2, Info, Route as RouteIcon, CheckSquare, Square, RefreshCcw, Database, Table, X, ClipboardList, Settings, Map as MapIcon, Box, Weight, Tag, Timer, AlertOctagon, MapPin, Phone } from 'lucide-react';
import Drawer from './ui/Drawer';
import { AVAILABLE_SKILLS, PRIORITY_LEVELS } from '../constants';

interface SidebarProps {
  nodes: VRPNode[];
  fleet: FleetConfig;
  setFleet: React.Dispatch<React.SetStateAction<FleetConfig>>;
  selectedNodeId: string | null;
  onUpdateNode: (id: string, updates: Partial<VRPNode>) => void;
  onDeleteNode: (id: string) => void;
  onSolve: () => void;
  onClearSolution: () => void;
  isSolving: boolean;
  solution: VRPSolution | null;
  isSettingsOpen: boolean;
  onCloseSettings: () => void;
  onCloseNodeDrawer: () => void;
  onReset: () => void;
  onLoadDemo: () => void;
  
  siteConfig: SiteConfig;
  setSiteConfig: React.Dispatch<React.SetStateAction<SiteConfig>>;

  onOpenFleetModal: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  nodes,
  fleet,
  setFleet,
  selectedNodeId,
  onUpdateNode,
  onDeleteNode,
  onSolve,
  onClearSolution,
  isSolving,
  solution,
  isSettingsOpen,
  onCloseSettings,
  onCloseNodeDrawer,
  onReset,
  onLoadDemo,
  siteConfig,
  setSiteConfig,
  onOpenFleetModal
}) => {
  const selectedNode = nodes.find(n => n.id === selectedNodeId);
  const customerCount = nodes.filter(n => n.type === LocationType.CUSTOMER).length;
  const depotCount = nodes.filter(n => n.type === LocationType.DEPOT).length;
  const isValid = customerCount > 0 && depotCount > 0;
  const [isMatrixOpen, setIsMatrixOpen] = useState(false);
  
  // Secret Planner Config Logic
  const [clickCount, setClickCount] = useState(0);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (clickCount > 0) {
      timer = setTimeout(() => setClickCount(0), 2000); 
    }
    if (clickCount === 5) {
      setIsConfigModalOpen(true);
      setClickCount(0);
    }
    return () => clearTimeout(timer);
  }, [clickCount]);

  const handleLogoClick = () => {
    setClickCount(prev => prev + 1);
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; 
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; 
    return d;
  };

  const toggleNodeSkill = (node: VRPNode, skill: string) => {
     const current = node.requiredSkills || [];
     const updated = current.includes(skill) 
        ? current.filter(s => s !== skill)
        : [...current, skill];
     onUpdateNode(node.id, { requiredSkills: updated });
  };

  return (
    <>
      {/* LEFT DRAWER: Parameters & Fleet Config */}
      <Drawer 
        isOpen={isSettingsOpen} 
        onClose={onCloseSettings} 
        title="Configuración & Parámetros" 
        side="left"
      >
        {/* HEADER LOGO AREA */}
        <div className="flex justify-center mb-6">
           <div 
             className="cursor-pointer select-none relative group"
             onClick={handleLogoClick}
           >
             <img 
               src="agti.png" 
               alt="AGTI SA" 
               className="h-16 object-contain"
               onError={(e) => {
                 (e.target as HTMLImageElement).style.display = 'none';
                 const parent = (e.target as HTMLImageElement).parentElement;
                 if (parent) {
                   parent.innerText = "AGTI SA";
                   parent.className = "text-2xl font-black text-indigo-900 tracking-tighter border-4 border-indigo-900 p-2";
                 }
               }}
             />
           </div>
        </div>

        {/* Fleet Config Section */}
        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <Truck size={16} /> Flota Multi-Depósito
          </h3>
          
          <button
             onClick={onOpenFleetModal}
             className="w-full py-3 bg-white border-2 border-indigo-600 border-dashed rounded-xl flex flex-col items-center justify-center text-indigo-700 gap-2 hover:bg-indigo-50 transition-colors group"
          >
             <Settings size={24} className="group-hover:rotate-90 transition-transform duration-500" />
             <span className="font-bold">Gestionar Vehículos y Costos</span>
             <span className="text-xs font-normal text-slate-500">Asignar depósitos, habilidades y capacidad</span>
          </button>
        </section>

        <hr className="border-slate-100" />

        {/* Route Optimization Options */}
        <section className="space-y-4">
           <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <RouteIcon size={16} /> Opciones Globales
          </h3>
          
          <div 
            className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100 transition-colors"
            onClick={() => setFleet({ ...fleet, preferDirectRoutes: !fleet.preferDirectRoutes })}
          >
             <div className={`text-indigo-600 transition-transform ${fleet.preferDirectRoutes ? 'scale-110' : 'scale-100'}`}>
               {fleet.preferDirectRoutes ? <CheckSquare size={20} /> : <Square size={20} />}
             </div>
             <div className="flex-1 select-none">
               <span className="text-sm font-medium text-slate-700 block">Preferir rutas directas</span>
               <span className="text-xs text-slate-400 block">Priorizar menor tiempo/distancia.</span>
             </div>
          </div>
        </section>

        <hr className="border-slate-100" />

        {/* Data Management */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
             <Database size={16} /> Gestión de Datos
          </h3>
          <div className="grid grid-cols-2 gap-2">
             <button 
                onClick={onReset}
                className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-red-600 transition-colors"
             >
               <Trash2 size={14} /> Reset
             </button>
             <button 
                onClick={onLoadDemo}
                className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-lg hover:bg-indigo-100 transition-colors"
             >
               <RefreshCcw size={14} /> Cargar Demo
             </button>
          </div>
          <button
             onClick={() => setIsMatrixOpen(true)}
             disabled={nodes.length < 2}
             className={`w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium border rounded-lg transition-colors ${nodes.length < 2 ? 'text-slate-300 bg-slate-50 border-slate-100 cursor-not-allowed' : 'text-slate-600 bg-white border-slate-200 hover:bg-slate-50 hover:text-slate-900'}`}
          >
             <Table size={14} /> Ver Matriz de Distancias
          </button>
        </section>

        <hr className="border-slate-100" />

        {/* Stats Section */}
        {solution && (
           <section className="bg-indigo-50 p-4 rounded-xl border border-indigo-100">
             <h3 className="text-indigo-900 font-semibold text-sm mb-3 flex items-center gap-2">
               <ClipboardList size={16} /> Resultados
             </h3>
             
             <div className="grid grid-cols-2 gap-4 mb-4">
               <div>
                 <p className="text-xs text-indigo-500 uppercase">Distancia Total</p>
                 <p className="text-lg font-bold text-indigo-700">{solution.totalDistance.toFixed(1)} km</p>
               </div>
               <div>
                 <p className="text-xs text-indigo-500 uppercase">Costo Total</p>
                 <p className="text-lg font-bold text-indigo-700">${solution.totalCost}</p>
               </div>
             </div>

             <div className="space-y-3">
                <p className="text-xs text-indigo-500 uppercase font-semibold">Detalle por Ruta</p>
                {solution.routes.map(route => {
                    return (
                        <div key={route.vehicleId} className="bg-white p-3 rounded-lg border border-indigo-100 shadow-sm">
                             <div className="flex justify-between items-center mb-2 border-b border-slate-50 pb-2">
                                <div className="flex items-center gap-2">
                                   <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: route.color }} />
                                   <span className="font-bold text-sm text-slate-700 truncate w-32">{route.vehicleId}</span>
                                </div>
                             </div>
                             <div className="grid grid-cols-3 gap-2 text-xs">
                                <div className="flex flex-col">
                                   <span className="text-[10px] text-slate-400 uppercase">Dist.</span>
                                   <span className="font-mono font-medium">{route.totalDistance.toFixed(1)}km</span>
                                </div>
                                <div className="flex flex-col">
                                   <span className="text-[10px] text-slate-400 uppercase">Carga</span>
                                   <span className="font-mono font-medium">{route.totalLoad}kg</span>
                                </div>
                                <div className="flex flex-col">
                                   <span className="text-[10px] text-slate-400 uppercase">Costo</span>
                                   <span className="font-mono font-medium">${route.cost}</span>
                                </div>
                             </div>
                        </div>
                    );
                })}
             </div>
           </section>
        )}

        {/* Actions */}
        <div className="pt-4 pb-6 space-y-3">
          <button
            onClick={onSolve}
            disabled={isSolving || !isValid}
            className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold shadow-lg transition-all
              ${isSolving || !isValid 
                ? 'bg-slate-300 text-slate-500 cursor-not-allowed' 
                : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-indigo-500/30'
              }`}
          >
            {isSolving ? <Loader2 className="animate-spin" /> : <Play size={20} fill="currentColor" />}
            {isSolving ? 'Optimizando...' : 'Resolver MDVRP'}
          </button>
          
          {solution && (
             <button
               onClick={onClearSolution}
               className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 hover:text-slate-900 transition-all"
             >
                <Trash2 size={16} /> Limpiar Solución
             </button>
          )}
        </div>
      </Drawer>

      {/* RIGHT DRAWER: Node Inspector */}
      <Drawer
        isOpen={!!selectedNodeId}
        onClose={onCloseNodeDrawer}
        title="Propiedades del Nodo"
        side="right"
      >
        {selectedNode ? (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                 <div className="flex justify-between items-center mb-2">
                    <span className={`text-xs font-bold px-2 py-1 rounded ${selectedNode.type === LocationType.DEPOT ? 'bg-black text-white' : 'bg-indigo-100 text-indigo-800'}`}>
                      {selectedNode.type === LocationType.DEPOT ? 'DEPÓSITO' : 'CLIENTE'}
                    </span>
                    <span className="text-xs font-mono text-slate-400 truncate max-w-[100px]">{selectedNode.name || selectedNode.id}</span>
                 </div>
                 
                 {selectedNode.type === LocationType.DEPOT && (
                   <div className="mb-2">
                     <label className="text-xs text-slate-500 block">Nombre</label>
                     <input 
                        type="text" 
                        className="w-full text-sm bg-white border rounded px-2 py-1"
                        value={selectedNode.name || ''}
                        onChange={(e) => onUpdateNode(selectedNode.id, { name: e.target.value })}
                        placeholder="Nombre del Depósito"
                     />
                   </div>
                 )}
                 
                 {selectedNode.addressText && (
                   <div className="mb-2 flex items-start gap-1.5 text-xs text-slate-600 bg-white p-2 rounded border border-slate-100">
                      <MapPin size={12} className="shrink-0 mt-0.5 text-slate-400"/>
                      <span>{selectedNode.addressText}</span>
                   </div>
                 )}
                 
                 {selectedNode.contactInfo && (
                   <div className="mb-2 flex items-center gap-1.5 text-xs text-slate-600 bg-white p-2 rounded border border-slate-100">
                      <Phone size={12} className="text-slate-400"/>
                      <span>{selectedNode.contactInfo}</span>
                   </div>
                 )}

                 <p className="text-xs text-slate-500 mt-2">
                    Lat/Lng: {selectedNode.position.lat.toFixed(4)}, {selectedNode.position.lng.toFixed(4)}
                 </p>
              </div>

              {/* Dimensions */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase mb-3 flex items-center gap-2"><Box size={14}/> Carga y Dimensiones</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1">
                       <Weight size={12}/> Peso (kg)
                    </label>
                    <input
                      type="number"
                      min="0"
                      disabled={selectedNode.type === LocationType.DEPOT}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-100"
                      value={selectedNode.demandWeight ?? selectedNode.demand} // Fallback for backward comp
                      onChange={(e) => onUpdateNode(selectedNode.id, { demandWeight: parseFloat(e.target.value) || 0, demand: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1">
                       <Box size={12}/> Volumen (m³)
                    </label>
                    <input
                      type="number"
                      min="0"
                      disabled={selectedNode.type === LocationType.DEPOT}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-100"
                      value={selectedNode.demandVolume || 0}
                      onChange={(e) => onUpdateNode(selectedNode.id, { demandVolume: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>

              {/* Operations Section (Service Time & Priority) */}
              {selectedNode.type === LocationType.CUSTOMER && (
                <div>
                   <h4 className="text-xs font-bold text-slate-400 uppercase mb-3 flex items-center gap-2"><Timer size={14}/> Operativa de Entrega</h4>
                   <div className="space-y-4">
                      
                      {/* Service Duration */}
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Tiempo de Servicio / Descarga (min)</label>
                        <input
                          type="number"
                          min="0"
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                          value={selectedNode.serviceDuration || 0}
                          onChange={(e) => onUpdateNode(selectedNode.id, { serviceDuration: parseInt(e.target.value) || 0 })}
                          placeholder="0 min"
                        />
                        <p className="text-[10px] text-slate-400 mt-1">Tiempo que el vehículo permanece detenido en el cliente.</p>
                      </div>

                      {/* Priority */}
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-2">
                           <AlertOctagon size={12} /> Prioridad del Cliente
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                           {PRIORITY_LEVELS.map((lvl) => (
                             <div 
                               key={lvl.value}
                               onClick={() => onUpdateNode(selectedNode.id, { priority: lvl.value })}
                               className={`cursor-pointer px-3 py-2 rounded-lg border text-xs font-medium flex items-center justify-center text-center transition-all
                                 ${(selectedNode.priority || 'medium') === lvl.value 
                                   ? `border-transparent ring-2 ring-offset-1 ring-indigo-500 ${lvl.color}` 
                                   : 'border-slate-200 text-slate-500 bg-white hover:bg-slate-50'
                                 }`}
                             >
                               {lvl.label.split(' ')[0]}
                             </div>
                           ))}
                        </div>
                      </div>

                   </div>
                </div>
              )}

              {/* Skills */}
              {selectedNode.type === LocationType.CUSTOMER && (
                <div>
                   <h4 className="text-xs font-bold text-slate-400 uppercase mb-3 flex items-center gap-2"><Tag size={14}/> Habilidades Requeridas</h4>
                   <div className="flex flex-wrap gap-2">
                      {AVAILABLE_SKILLS.map(skill => (
                        <button
                          key={skill}
                          onClick={() => toggleNodeSkill(selectedNode, skill)}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                             (selectedNode.requiredSkills || []).includes(skill)
                              ? 'bg-indigo-100 border-indigo-500 text-indigo-900'
                              : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          {skill}
                        </button>
                      ))}
                   </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                  <Clock size={16} className="text-slate-400" /> Ventana de Tiempo
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-xs text-slate-500 mb-1 block">Inicio (Hora)</span>
                    <input
                      type="number"
                      min="0"
                      max="24"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={selectedNode.timeWindow.start}
                      onChange={(e) => onUpdateNode(selectedNode.id, { 
                        timeWindow: { ...selectedNode.timeWindow, start: parseInt(e.target.value) || 0 } 
                      })}
                    />
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 mb-1 block">Fin (Hora)</span>
                    <input
                      type="number"
                      min="0"
                      max="24"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={selectedNode.timeWindow.end}
                      onChange={(e) => onUpdateNode(selectedNode.id, { 
                        timeWindow: { ...selectedNode.timeWindow, end: parseInt(e.target.value) || 24 } 
                      })}
                    />
                  </div>
                </div>
              </div>
              
              <hr className="border-slate-100" />

              {/* Actions */}
              <div className="space-y-3">
                {selectedNode.type === LocationType.CUSTOMER && (
                  <button
                    onClick={() => onUpdateNode(selectedNode.id, { type: LocationType.DEPOT, demandWeight: 0, demandVolume: 0, name: 'Nuevo Depósito' })}
                    className="w-full py-2 px-4 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all"
                  >
                    Convertir en Depósito
                  </button>
                )}

                <button 
                  onClick={() => onDeleteNode(selectedNode.id)}
                  className="w-full py-2 px-4 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600 hover:bg-red-100 transition-all flex items-center justify-center gap-2"
                >
                  <Trash2 size={16} /> Eliminar Nodo
                </button>
              </div>
            </div>
          ) : (
             <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                Selecciona un nodo.
             </div>
          )}
      </Drawer>

      {/* Matrix Modal */}
      {isMatrixOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[80vh] flex flex-col">
            <div className="flex justify-between items-center p-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Table size={20} className="text-indigo-600" />
                Matriz de Distancias
              </h2>
              <button onClick={() => setIsMatrixOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                <X size={20} className="text-slate-500" />
              </button>
            </div>
            <div className="overflow-auto p-4 custom-scrollbar">
              <table className="w-full border-collapse text-xs text-right font-mono">
                <thead>
                  <tr>
                    <th className="p-2 bg-slate-50 text-left border-b border-slate-200 sticky top-0 z-10 text-slate-500">Origen \ Destino</th>
                    {nodes.map(n => (
                      <th key={n.id} className="p-2 bg-slate-50 border-b border-slate-200 min-w-[60px] sticky top-0 z-10 text-slate-600">
                         <div className="flex flex-col items-center">
                           <span className={`w-2 h-2 rounded-full mb-1 ${n.type === LocationType.DEPOT ? 'bg-black' : 'bg-slate-400'}`} />
                           {n.id.split('-').pop()}
                         </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {nodes.map(source => (
                    <tr key={source.id} className="hover:bg-slate-50">
                      <td className="p-2 border-b border-slate-100 text-left font-medium bg-slate-50 sticky left-0 text-slate-700">
                         <span className={`inline-block w-2 h-2 rounded-full mr-2 ${source.type === LocationType.DEPOT ? 'bg-black' : 'bg-slate-400'}`} />
                         {source.id.split('-').pop()}
                      </td>
                      {nodes.map(target => {
                        const dist = calculateDistance(source.position.lat, source.position.lng, target.position.lat, target.position.lng);
                        return (
                          <td key={target.id} className={`p-2 border-b border-slate-100 ${dist === 0 ? 'text-slate-200' : 'text-slate-600'}`}>
                            {dist === 0 ? '-' : dist.toFixed(2)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Config Modal */}
      {isConfigModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-md animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-indigo-900 text-white p-4 flex justify-between items-center">
              <h2 className="font-bold flex items-center gap-2">
                <Settings size={20} /> Configuración
              </h2>
              <button onClick={() => setIsConfigModalOpen(false)} className="hover:bg-indigo-800 p-1 rounded">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">OpenRouteService API Key</label>
                <input 
                  type="password" 
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
                  value={siteConfig.orsApiKey}
                  onChange={(e) => setSiteConfig({...siteConfig, orsApiKey: e.target.value})}
                />
              </div>
              <div className="space-y-3">
                <div 
                  className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${siteConfig.useOrsForMatrix ? 'bg-indigo-50 border-indigo-200' : 'bg-slate-50 border-slate-200'}`}
                  onClick={() => setSiteConfig(prev => ({...prev, useOrsForMatrix: !prev.useOrsForMatrix}))}
                >
                   <span className="text-sm font-medium">Usar Matriz Real</span>
                   {siteConfig.useOrsForMatrix && <CheckSquare size={16} className="text-indigo-600" />}
                </div>
                <div 
                  className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${siteConfig.useOrsForPolylines ? 'bg-indigo-50 border-indigo-200' : 'bg-slate-50 border-slate-200'}`}
                  onClick={() => setSiteConfig(prev => ({...prev, useOrsForPolylines: !prev.useOrsForPolylines}))}
                >
                   <span className="text-sm font-medium">Dibujar Polylines</span>
                   {siteConfig.useOrsForPolylines && <CheckSquare size={16} className="text-indigo-600" />}
                </div>
              </div>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button 
                onClick={() => setIsConfigModalOpen(false)}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium text-sm"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
