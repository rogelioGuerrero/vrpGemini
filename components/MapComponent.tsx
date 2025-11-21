
import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { VRPNode, LocationType, VRPSolution, Coordinate, Vehicle, PendingOrder } from '../types';

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface MapProps {
  nodes: VRPNode[];
  vehicles: Vehicle[]; // Needed to find start depots for routes
  solution: VRPSolution | null;
  selectedNodeId: string | null;
  addMode: 'customer' | 'depot' | null;
  placingOrder: PendingOrder | null;
  onAddNode: (coord: Coordinate, type: LocationType) => void;
  onSelectNode: (nodeId: string) => void;
}

const LocationMarker = ({ 
  onAddNode, 
  addMode 
}: { 
  onAddNode: (c: Coordinate, t: LocationType) => void,
  addMode: 'customer' | 'depot' | null 
}) => {
  useMapEvents({
    click(e) {
      if (addMode === 'customer') {
        onAddNode({ lat: e.latlng.lat, lng: e.latlng.lng }, LocationType.CUSTOMER);
      } else if (addMode === 'depot') {
        onAddNode({ lat: e.latlng.lat, lng: e.latlng.lng }, LocationType.DEPOT);
      }
    },
  });
  return null;
};

// Controller to fly map to placing order location
const MapController = ({ placingOrder }: { placingOrder: PendingOrder | null }) => {
  const map = useMap();
  
  useEffect(() => {
    if (placingOrder && placingOrder.suggestedPosition) {
      map.flyTo(
        [placingOrder.suggestedPosition.lat, placingOrder.suggestedPosition.lng], 
        16, 
        { duration: 1.5 }
      );
    }
  }, [placingOrder, map]);

  return null;
};

// Custom Icons
const createCustomIcon = (color: string, isDepot: boolean, isSelected: boolean) => {
  const size = isDepot ? 24 : 16;
  const finalSize = isSelected ? size * 1.3 : size;
  const zIndex = isDepot ? 1000 : 500;

  return L.divIcon({
    className: 'custom-icon',
    html: `<div style="
      background-color: ${color};
      width: ${finalSize}px;
      height: ${finalSize}px;
      border-radius: 50%;
      border: ${isSelected ? '3px' : '2px'} solid white;
      box-shadow: 0 0 ${isSelected ? '12px' : '6px'} rgba(0,0,0,${isSelected ? 0.6 : 0.4});
      transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      position: relative;
      z-index: ${zIndex};
    ">
       ${isDepot ? '<div style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); width:40%; height:40%; background:white; border-radius:50%;"></div>' : ''}
    </div>`,
    iconSize: [finalSize, finalSize],
    iconAnchor: [finalSize / 2, finalSize / 2],
  });
};

// Ghost Icon for suggested placement
const ghostIcon = L.divIcon({
  className: 'ghost-icon',
  html: `<div style="
    background-color: rgba(79, 70, 229, 0.5);
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 2px dashed white;
    animation: pulse 2s infinite;
  "></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const MapComponent: React.FC<MapProps> = ({ nodes, vehicles, solution, selectedNodeId, addMode, placingOrder, onAddNode, onSelectNode }) => {
  const [mousePos, setMousePos] = useState<{x: number, y: number} | null>(null);
  
  const getNodePos = (id: string): [number, number] | null => {
    const node = nodes.find(n => n.id === id);
    return node ? [node.position.lat, node.position.lng] : null;
  };

  const getNodeRouteInfo = (nodeId: string) => {
    if (!solution) return null;
    for (const route of solution.routes) {
      const step = route.steps.find(s => s.nodeId === nodeId);
      if (step) {
        return {
          vehicleId: route.vehicleId,
          arrivalTime: step.arrivalTime,
          color: route.color
        };
      }
    }
    return null;
  };

  const formatTime = (time: number) => {
    const hours = Math.floor(time);
    const minutes = Math.round((time - hours) * 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  };

  const selectedRoute = useMemo(() => {
    if (!solution || !selectedNodeId) return null;
    return solution.routes.find(r => r.steps.some(s => s.nodeId === selectedNodeId));
  }, [solution, selectedNodeId]);

  const MouseTracker = () => {
    useMapEvents({
      mousemove(e) {
        setMousePos({ x: e.originalEvent.clientX, y: e.originalEvent.clientY });
      },
      mouseout() {
        setMousePos(null);
      }
    });
    return null;
  };

  return (
    <div className="h-full w-full relative z-0 group">
      <style>{`
        @keyframes pulse {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(79, 70, 229, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 10px rgba(79, 70, 229, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(79, 70, 229, 0); }
        }
      `}</style>
      <MapContainer 
        center={[40.4168, -3.7038]} 
        zoom={13} 
        scrollWheelZoom={true} 
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />
        
        <LocationMarker onAddNode={onAddNode} addMode={addMode} />
        <MouseTracker />
        <MapController placingOrder={placingOrder} />

        {/* Ghost Marker for Placing Order */}
        {placingOrder && placingOrder.suggestedPosition && (
           <Marker 
             position={[placingOrder.suggestedPosition.lat, placingOrder.suggestedPosition.lng]}
             icon={ghostIcon}
             zIndexOffset={1000}
           >
              <Popup offset={[0, -10]}>
                <div className="text-xs font-bold text-indigo-600">Ubicación Sugerida por Cliente</div>
                <div className="text-[10px] text-slate-500">Haz clic para confirmar aquí o selecciona otro punto.</div>
              </Popup>
           </Marker>
        )}

        {nodes.map((node) => {
          const routeInfo = getNodeRouteInfo(node.id);
          const markerColor = routeInfo ? routeInfo.color : (node.type === LocationType.DEPOT ? '#0f172a' : '#64748b');
          const isSelected = node.id === selectedNodeId;

          return (
            <Marker
              key={node.id}
              position={[node.position.lat, node.position.lng]}
              icon={createCustomIcon(markerColor, node.type === LocationType.DEPOT, isSelected)}
              eventHandlers={{ click: () => onSelectNode(node.id) }}
            >
              <Popup>
                <div className="text-sm min-w-[150px]">
                  <div className="font-bold mb-1 border-b pb-1">
                    {node.type === LocationType.DEPOT ? 'Depósito' : 'Cliente'}
                  </div>
                  <div className="space-y-1 text-slate-600">
                    <div>ID: <span className="font-mono text-xs">{node.id}</span></div>
                    <div>Peso: {node.demandWeight}kg | Vol: {node.demandVolume}m³</div>
                    {node.requiredSkills && node.requiredSkills.length > 0 && (
                      <div className="text-xs flex flex-wrap gap-1 mt-1">
                         {node.requiredSkills.map(s => <span key={s} className="bg-slate-100 px-1 rounded border">{s}</span>)}
                      </div>
                    )}
                    {routeInfo && (
                      <div className="mt-2 pt-2 border-t border-dashed border-slate-200 bg-slate-50 -mx-1 px-1 rounded">
                        <div className="font-semibold text-indigo-600">Ruta Asignada</div>
                        <div>Vehículo: {routeInfo.vehicleId}</div>
                        <div>Llegada: {formatTime(routeInfo.arrivalTime)}</div>
                      </div>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {solution && solution.routes.map((route) => {
           let positions: [number, number][] = [];
           
           if (route.geometry && route.geometry.length > 0) {
              positions = route.geometry;
           } else {
              // Fallback: Connect Depot -> Customers -> Depot
              // IMPORTANT: Find the CORRECT depot for this vehicle
              const vehicle = vehicles.find(v => v.id === route.vehicleId);
              const startDepot = vehicle ? nodes.find(n => n.id === vehicle.startDepotId) : null;
              const endDepot = vehicle ? nodes.find(n => n.id === vehicle.endDepotId) : null;
              
              if (startDepot) positions.push([startDepot.position.lat, startDepot.position.lng]);
              
              route.steps.forEach(step => {
                const pos = getNodePos(step.nodeId);
                if (pos) positions.push(pos);
              });
              
              if (endDepot) positions.push([endDepot.position.lat, endDepot.position.lng]);
              else if (startDepot) positions.push([startDepot.position.lat, startDepot.position.lng]);
           }

           const isRouteSelected = selectedRoute?.vehicleId === route.vehicleId;
           const isDimmed = selectedRoute && !isRouteSelected;
           
           return (
             <React.Fragment key={route.vehicleId}>
               <Polyline 
                 positions={positions} 
                 pathOptions={{ 
                   color: route.color, 
                   weight: isRouteSelected ? 8 : (isDimmed ? 3 : 5), 
                   opacity: isRouteSelected ? 1 : (isDimmed ? 0.3 : 0.8), 
                   lineJoin: 'round',
                   lineCap: 'round'
                 }} 
                 eventHandlers={{
                   click: () => {
                     const firstStep = route.steps.find(s => nodes.some(n => n.id === s.nodeId && n.type === LocationType.CUSTOMER));
                     if (firstStep) onSelectNode(firstStep.nodeId);
                   }
                 }}
               >
                  <Popup>
                     <div className="text-xs">
                       <b>Ruta: {route.vehicleId}</b><br/>
                       Distancia: {route.totalDistance.toFixed(2)} km<br/>
                       Costo: ${route.cost}
                     </div>
                  </Popup>
               </Polyline>
             </React.Fragment>
           );
        })}
      </MapContainer>

      {selectedRoute && mousePos && (
        <div 
          className="fixed pointer-events-none z-[9999] bg-white/95 backdrop-blur p-3 rounded-lg shadow-xl border border-slate-200 min-w-[180px]"
          style={{ top: mousePos.y + 20, left: mousePos.x + 20 }}
        >
          <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-100">
            <div className="w-3 h-3 rounded-full shadow-sm ring-2 ring-white" style={{ backgroundColor: selectedRoute.color }}></div>
            <span className="font-bold text-sm text-slate-800">{selectedRoute.vehicleId}</span>
          </div>
          <div className="space-y-1.5 text-xs text-slate-600">
            <div>Distancia: <b>{selectedRoute.totalDistance.toFixed(2)} km</b></div>
            <div>Carga Total: <b>{selectedRoute.totalLoad} kg</b></div>
            <div>Paradas: <b>{selectedRoute.steps.length}</b></div>
            <div>Costo Operativo: <b>${selectedRoute.cost}</b></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MapComponent;
