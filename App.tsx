
import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import MapComponent from './components/MapComponent';
import DraggableToolbar from './components/ui/DraggableToolbar';
import HistoryDashboard from './components/HistoryDashboard';
import FleetModal from './components/FleetModal';
import OrderInbox from './components/OrderInbox';
import { VRPNode, FleetConfig, LocationType, Coordinate, VRPSolution, SiteConfig, DEFAULT_SITE_CONFIG, OptimizationRecord, Vehicle, PendingOrder } from './types';
import { DEFAULT_FLEET_CONFIG, MOCK_NODES } from './constants';
import { solveVRP } from './services/geminiService';
import { getOrsMatrix, getOrsPolyline } from './services/orsService';

function App() {
  const [nodes, setNodes] = useState<VRPNode[]>(MOCK_NODES);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [fleetConfig, setFleetConfig] = useState<FleetConfig>(DEFAULT_FLEET_CONFIG);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [solution, setSolution] = useState<VRPSolution | null>(null);
  const [isSolving, setIsSolving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(true);
  const [addMode, setAddMode] = useState<'customer' | 'depot' | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isFleetModalOpen, setIsFleetModalOpen] = useState(false);
  
  // New States for Order Inbox
  const [isInboxOpen, setIsInboxOpen] = useState(false);
  const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>([]);
  const [placingOrder, setPlacingOrder] = useState<PendingOrder | null>(null);

  // History State
  const [history, setHistory] = useState<OptimizationRecord[]>(() => {
    try {
      const saved = localStorage.getItem('vrp-history');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Failed to load history", e);
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('vrp-history', JSON.stringify(history));
    } catch (e) {
      console.error("Failed to save history", e);
    }
  }, [history]);

  // Site Config
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => {
    const saved = localStorage.getItem('vrp-site-config');
    return saved ? JSON.parse(saved) : DEFAULT_SITE_CONFIG;
  });

  useEffect(() => {
    localStorage.setItem('vrp-site-config', JSON.stringify(siteConfig));
  }, [siteConfig]);

  const handleAddNode = (coord: Coordinate, type: LocationType) => {
    
    // Special Case: Converting a Pending Order to a Node
    if (placingOrder) {
        const newNode: VRPNode = {
            id: `c-${Date.now()}`,
            type: LocationType.CUSTOMER,
            position: coord, // Use the coordinate clicked on the map
            name: placingOrder.name,
            contactInfo: placingOrder.contactInfo,
            addressText: placingOrder.addressText,
            demandWeight: placingOrder.demandWeight,
            demandVolume: placingOrder.demandVolume,
            timeWindow: placingOrder.timeWindow,
            requiredSkills: placingOrder.requiredSkills,
            priority: placingOrder.priority,
            serviceDuration: placingOrder.serviceDuration
        };
        setNodes([...nodes, newNode]);
        setPendingOrders(prev => prev.filter(o => o.id !== placingOrder.id));
        setPlacingOrder(null); // Exit placement mode
        setAddMode(null); // Clear map click mode
        setIsInboxOpen(true); // Re-open inbox to show progress or remaining items
        setSelectedNodeId(newNode.id);
        setSolution(null);
        return;
    }

    // Normal Manual Add
    const newNode: VRPNode = {
      id: type === LocationType.DEPOT 
          ? `depot-${Date.now()}` 
          : `c-${Date.now()}`,
      type: type,
      position: coord,
      demandWeight: type === LocationType.DEPOT ? 0 : 10,
      demandVolume: type === LocationType.DEPOT ? 0 : 1,
      requiredSkills: [],
      serviceDuration: 15, // Default 15 min service
      priority: 'medium',
      timeWindow: type === LocationType.DEPOT ? { start: 8, end: 20 } : { start: 9, end: 17 },
      name: type === LocationType.DEPOT ? `Depósito ${nodes.filter(n=>n.type===LocationType.DEPOT).length + 1}` : undefined
    };
    setNodes([...nodes, newNode]);
    setSelectedNodeId(newNode.id);
    setSolution(null);
  };

  const handleUpdateNode = (id: string, updates: Partial<VRPNode>) => {
    setNodes(nodes.map(n => n.id === id ? { ...n, ...updates } : n));
  };

  const handleDeleteNode = (id: string) => {
    const nodeToDelete = nodes.find(n => n.id === id);
    if (nodeToDelete?.type === LocationType.DEPOT) {
       const assignedVehicles = vehicles.filter(v => v.startDepotId === id || v.endDepotId === id);
       if (assignedVehicles.length > 0) {
         if(!confirm(`Hay ${assignedVehicles.length} vehículos asignados a este depósito. Si lo borras, estos vehículos quedarán desasignados. ¿Continuar?`)) {
           return;
         }
         setVehicles(prev => prev.map(v => v.startDepotId === id ? { ...v, startDepotId: '', endDepotId: '' } : v));
       }
    }
    setNodes(nodes.filter(n => n.id !== id));
    if (selectedNodeId === id) setSelectedNodeId(null);
    setSolution(null);
  };

  const saveToHistory = (currentSolution: VRPSolution, currentNodes: VRPNode[], currentVehicles: Vehicle[]) => {
     const newRecord: OptimizationRecord = {
       id: crypto.randomUUID(),
       timestamp: Date.now(),
       name: `Plan ${new Date().toLocaleTimeString()}`,
       nodes: currentNodes,
       vehicles: currentVehicles,
       solution: currentSolution,
       summary: {
         totalDistance: currentSolution.totalDistance,
         totalCost: currentSolution.totalCost,
         vehicleCount: currentSolution.routes.length,
         customerCount: currentNodes.filter(n => n.type === LocationType.CUSTOMER).length,
         unassigned: currentSolution.totalUnassigned
       }
     };
     setHistory(prev => [...prev, newRecord]);
  };

  const handleLoadHistoryRecord = (record: OptimizationRecord) => {
    setNodes(record.nodes);
    setVehicles(record.vehicles || []); // Backwards compat
    setSolution(record.solution);
    setIsHistoryOpen(false);
  };
  
  const handleDeleteHistoryRecord = (id: string) => {
    setHistory(prev => prev.filter(h => h.id !== id));
  };

  const handleSolve = async () => {
    setIsSolving(true);
    setError(null);
    try {
      const depots = nodes.filter(n => n.type === LocationType.DEPOT);
      const customers = nodes.filter(n => n.type === LocationType.CUSTOMER);

      if (depots.length === 0) throw new Error("Debes crear al menos un Depósito en el mapa.");
      if (customers.length === 0) throw new Error("Debes crear al menos un Cliente.");

      // Fallback vehicle if none created by user, but prompt them to manage it.
      let vehiclesToUse = vehicles;
      if (vehicles.length === 0) {
         const confirmDefault = confirm("No has configurado vehículos. ¿Deseas usar un vehículo genérico para resolver?");
         if (!confirmDefault) {
           setIsFleetModalOpen(true);
           setIsSolving(false);
           return;
         }
         const defaultVehicle: Vehicle = {
           id: 'v-generic',
           name: 'Vehículo Genérico',
           startDepotId: depots[0].id,
           endDepotId: depots[0].id,
           capacityWeight: 1000,
           capacityVolume: 100,
           skills: [],
           fixedCost: 20,
           costPerKm: 0.5,
           maxDistance: 2000,
           maxStops: 50
         };
         vehiclesToUse = [defaultVehicle];
      }

      // 1. Check for unassigned vehicles (missing depot)
      const invalidVehicles = vehiclesToUse.filter(v => !v.startDepotId || !nodes.find(n => n.id === v.startDepotId));
      if (invalidVehicles.length > 0) {
        throw new Error(`Hay ${invalidVehicles.length} vehículos con depósitos no válidos. Revisa la configuración de flota.`);
      }

      // 2. Get Matrix (Optional)
      let matrixText = undefined;
      if (siteConfig.useOrsForMatrix) {
         const matrixData = await getOrsMatrix(nodes, siteConfig.orsApiKey);
         if (matrixData) {
           const nodeIds = nodes.map(n => n.id);
           matrixText = "Matrix format: Row=From, Col=To, Value=Meters\n";
           matrixText += `IDs: ${nodeIds.join(',')}\n`;
           matrixText += JSON.stringify(matrixData.distances);
         }
      }

      // 3. Solve with Gemini
      const result = await solveVRP(nodes, vehiclesToUse, fleetConfig, matrixText);

      // 4. Fetch Polylines (Optional)
      if (siteConfig.useOrsForPolylines && siteConfig.orsApiKey) {
        const updatedRoutes = await Promise.all(result.routes.map(async (route) => {
           const assignedVehicle = vehiclesToUse.find(v => v.id === route.vehicleId);
           const startDepot = nodes.find(n => n.id === assignedVehicle?.startDepotId);
           const endDepot = nodes.find(n => n.id === assignedVehicle?.endDepotId);
           
           if (!startDepot) return route; // Should not happen

           const stops: Coordinate[] = [startDepot.position];
           
           route.steps.forEach(step => {
             const node = nodes.find(n => n.id === step.nodeId);
             if (node) stops.push(node.position);
           });

           if (endDepot) stops.push(endDepot.position);
           else stops.push(startDepot.position);

           const polyData = await getOrsPolyline(stops, siteConfig.orsApiKey);
           if (polyData) {
             return { ...route, geometry: polyData.geometry, totalDistance: polyData.distance / 1000 }; // Update dist with real road dist
           }
           return route;
        }));
        result.routes = updatedRoutes;
        // Recalculate totals based on real road data
        result.totalDistance = updatedRoutes.reduce((sum, r) => sum + r.totalDistance, 0);
      }

      setSolution(result);
      saveToHistory(result, nodes, vehiclesToUse);

    } catch (e: any) {
      console.error(e);
      setError(e.message || "Error desconocido al resolver.");
    } finally {
      setIsSolving(false);
    }
  };

  const handleClearSolution = () => setSolution(null);

  const handleActivatePlacement = (order: PendingOrder) => {
     setPlacingOrder(order);
     setIsInboxOpen(false); // Close inbox to clear view
     setAddMode('customer'); // Set map to click mode
  };

  return (
    <div className="w-full h-screen flex flex-col overflow-hidden bg-slate-100 relative">
      {/* Navigation Rail */}
      <DraggableToolbar 
        onToggleSettings={() => setIsSettingsOpen(!isSettingsOpen)}
        isSettingsOpen={isSettingsOpen}
        addMode={addMode}
        setAddMode={setAddMode}
        onToggleHistory={() => setIsHistoryOpen(true)}
        onToggleInbox={() => setIsInboxOpen(true)}
        pendingCount={pendingOrders.length}
      />

      {/* Placement Banner Overlay */}
      {placingOrder && (
         <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[2000] bg-indigo-900 text-white px-6 py-3 rounded-full shadow-xl flex items-center gap-4 animate-in slide-in-from-top-4">
            <div className="flex flex-col">
               <span className="font-bold text-sm">Ubicando Pedido: {placingOrder.name}</span>
               <span className="text-xs text-indigo-200 flex items-center gap-1">
                  {placingOrder.suggestedPosition ? '📍 Ubicación GPS Incluida' : placingOrder.addressText}
               </span>
            </div>
            <div className="h-8 w-[1px] bg-indigo-700 mx-1" />
            <span className="text-xs font-medium animate-pulse">Haz clic en el mapa para confirmar la ubicación</span>
            <button 
               onClick={() => { setPlacingOrder(null); setAddMode(null); setIsInboxOpen(true); }}
               className="bg-white/10 hover:bg-white/20 p-1 rounded-full"
            >
               &times; Cancelar
            </button>
         </div>
      )}

      {/* Main Content Area with padding for Sidebar */}
      <div className="flex-1 relative pl-16">
         <MapComponent 
            nodes={nodes} 
            vehicles={vehicles}
            solution={solution} 
            selectedNodeId={selectedNodeId}
            addMode={addMode}
            placingOrder={placingOrder}
            onAddNode={handleAddNode}
            onSelectNode={(id) => {
              setSelectedNodeId(id);
              if (!isSettingsOpen && !placingOrder) setIsSettingsOpen(true);
            }}
         />
      </div>

      <Sidebar 
        nodes={nodes}
        fleet={fleetConfig}
        setFleet={setFleetConfig}
        selectedNodeId={selectedNodeId}
        onUpdateNode={handleUpdateNode}
        onDeleteNode={handleDeleteNode}
        onSolve={handleSolve}
        onClearSolution={handleClearSolution}
        isSolving={isSolving}
        solution={solution}
        isSettingsOpen={isSettingsOpen && !placingOrder} // Hide sidebar when placing
        onCloseSettings={() => setIsSettingsOpen(false)}
        onCloseNodeDrawer={() => setSelectedNodeId(null)}
        onReset={() => {
          setNodes([]);
          setVehicles([]);
          setSolution(null);
          setPendingOrders([]);
        }}
        onLoadDemo={() => {
          setNodes(MOCK_NODES);
          setSolution(null);
        }}
        siteConfig={siteConfig}
        setSiteConfig={setSiteConfig}
        onOpenFleetModal={() => setIsFleetModalOpen(true)}
      />

      {/* Modals */}
      <FleetModal 
        isOpen={isFleetModalOpen}
        onClose={() => setIsFleetModalOpen(false)}
        vehicles={vehicles}
        setVehicles={setVehicles}
        nodes={nodes}
      />

      <HistoryDashboard 
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        onLoadRecord={handleLoadHistoryRecord}
        onDeleteRecord={handleDeleteHistoryRecord}
      />
      
      <OrderInbox 
        isOpen={isInboxOpen}
        onClose={() => setIsInboxOpen(false)}
        pendingOrders={pendingOrders}
        onAddOrder={(order) => setPendingOrders([...pendingOrders, order])}
        onActivatePlacement={handleActivatePlacement}
        onDeleteOrder={(id) => setPendingOrders(prev => prev.filter(o => o.id !== id))}
      />

      {/* Error Toast */}
      {error && (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-red-100 border border-red-200 text-red-800 px-6 py-3 rounded-xl shadow-lg z-[2000] flex items-center gap-3 animate-in slide-in-from-bottom-4">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="font-bold text-xl hover:text-red-950">&times;</button>
        </div>
      )}
    </div>
  );
}

export default App;
