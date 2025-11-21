
import React, { useState, useRef, useMemo, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import { PendingOrder, Coordinate } from '../types';
import { X, Plus, MapPin, Clock, User, Phone, Box, ExternalLink, Trash2, Locate, Crosshair, Search, Loader2, LayoutList, FilePlus } from 'lucide-react';
import { AVAILABLE_SKILLS, DEFAULT_CENTER } from '../constants';
import L from 'leaflet';

// Fix Leaflet default icon issue for this component specifically
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface OrderInboxProps {
  isOpen: boolean;
  onClose: () => void;
  pendingOrders: PendingOrder[];
  onAddOrder: (order: PendingOrder) => void;
  onActivatePlacement: (order: PendingOrder) => void;
  onDeleteOrder: (id: string) => void;
}

// Helper component to handle map clicks and marker dragging in the form
const FormLocationPicker = ({ 
  position, 
  setPosition 
}: { 
  position: Coordinate, 
  setPosition: (c: Coordinate) => void 
}) => {
  const markerRef = useRef<L.Marker>(null);
  const map = useMap();

  // Fly to position when it changes (e.g. via GPS button or Search)
  useEffect(() => {
    map.flyTo([position.lat, position.lng], 16, { duration: 1.5 });
    map.invalidateSize(); // Ensure tiles render correctly in modal
  }, [position, map]);

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker) {
          const ll = marker.getLatLng();
          setPosition({ lat: ll.lat, lng: ll.lng });
        }
      },
    }),
    [setPosition],
  );

  return (
    <Marker
      draggable={true}
      eventHandlers={eventHandlers}
      position={[position.lat, position.lng]}
      ref={markerRef}
    />
  );
};

const OrderInbox: React.FC<OrderInboxProps> = ({
  isOpen,
  onClose,
  pendingOrders,
  onAddOrder,
  onActivatePlacement,
  onDeleteOrder
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  
  // Form State
  const [newOrder, setNewOrder] = useState<Partial<PendingOrder>>({
    name: '',
    contactInfo: '',
    addressText: '',
    demandWeight: 10,
    demandVolume: 1,
    timeWindow: { start: 9, end: 18 },
    requiredSkills: [],
    priority: 'medium',
    serviceDuration: 15
  });

  // GPS & Map State
  const [gpsPosition, setGpsPosition] = useState<Coordinate>(DEFAULT_CENTER);
  const [hasGps, setHasGps] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  // Search State
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  if (!isOpen) return null;

  const handleLocateMe = () => {
    setIsLocating(true);
    if (!navigator.geolocation) {
      alert("Geolocalización no soportada por tu navegador");
      setIsLocating(false);
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setGpsPosition(coords);
        setHasGps(true);
        setIsLocating(false);
        // Optional: Reverse geocoding could go here to fill address text
      },
      (error) => {
        console.error("Error GPS:", error);
        let msg = "No se pudo obtener la ubicación.";
        if (error.code === 1) msg = "Permiso de ubicación denegado.";
        
        alert(msg);
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const handleSearchAddress = async () => {
    if (!newOrder.addressText || newOrder.addressText.length < 3) return;
    
    setIsSearchingAddress(true);
    setSearchResults([]);
    setShowDropdown(true);

    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(newOrder.addressText)}&limit=5`);
      if (response.ok) {
        const data = await response.json();
        setSearchResults(data);
      }
    } catch (error) {
      console.error("Geocoding error:", error);
    } finally {
      setIsSearchingAddress(false);
    }
  };

  const handleSelectAddress = (result: any) => {
    const lat = parseFloat(result.lat);
    const lon = parseFloat(result.lon);
    
    setGpsPosition({ lat, lng: lon });
    setHasGps(true);
    setNewOrder({ ...newOrder, addressText: result.display_name });
    setShowDropdown(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const order: PendingOrder = {
      id: `order-${Date.now()}`,
      createdAt: Date.now(),
      name: newOrder.name || 'Cliente Web',
      contactInfo: newOrder.contactInfo || '',
      addressText: newOrder.addressText || '',
      demandWeight: newOrder.demandWeight || 0,
      demandVolume: newOrder.demandVolume || 0,
      timeWindow: newOrder.timeWindow || { start: 9, end: 18 },
      requiredSkills: newOrder.requiredSkills || [],
      priority: newOrder.priority || 'medium',
      serviceDuration: newOrder.serviceDuration || 15,
      suggestedPosition: hasGps ? gpsPosition : undefined
    };
    onAddOrder(order);
    setIsFormOpen(false);
    
    // Reset
    setNewOrder({
        name: '',
        contactInfo: '',
        addressText: '',
        demandWeight: 10,
        demandVolume: 1,
        timeWindow: { start: 9, end: 18 },
        requiredSkills: [],
        priority: 'medium',
        serviceDuration: 15
    });
    setHasGps(false);
    setGpsPosition(DEFAULT_CENTER);
    setSearchResults([]);
  };

  const toggleSkill = (skill: string) => {
    const current = newOrder.requiredSkills || [];
    setNewOrder({
      ...newOrder,
      requiredSkills: current.includes(skill) 
        ? current.filter(s => s !== skill) 
        : [...current, skill]
    });
  };

  return (
    <div className="fixed inset-0 z-[1100] pointer-events-none flex justify-end">
      {/* Main Drawer Panel */}
      <div className={`w-96 bg-white shadow-2xl h-full pointer-events-auto flex flex-col border-l border-slate-200 transform transition-transform duration-300 ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        
        {/* Header */}
        <div className="bg-white text-slate-900 p-5 flex justify-between items-center border-b border-slate-200">
          <div>
            <h2 className="font-bold text-xl flex items-center gap-2 text-indigo-900">
              <LayoutList size={22} className="text-indigo-600" /> Portal de Gestión
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Solicitudes entrantes de servicio</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600">
            <X size={20} />
          </button>
        </div>

        {/* List of Orders */}
        <div className="flex-1 overflow-y-auto bg-slate-50 p-4 space-y-3 custom-scrollbar">
           {pendingOrders.length === 0 ? (
             <div className="flex flex-col items-center justify-center h-64 text-slate-400 text-center p-4 border-2 border-dashed border-slate-200 rounded-xl m-2">
               <div className="bg-white p-4 rounded-full mb-3 shadow-sm">
                 <Box size={32} className="text-slate-300" />
               </div>
               <p className="font-bold text-slate-600">Sin Solicitudes Pendientes</p>
               <p className="text-xs mt-1 text-slate-400 max-w-[200px]">Utiliza el botón inferior para registrar un nuevo pedido manual.</p>
             </div>
           ) : (
             pendingOrders.map(order => (
               <div key={order.id} className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 hover:border-indigo-300 transition-all group relative">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-bold text-slate-800">{order.name}</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <Clock size={10} /> {order.timeWindow.start}:00 - {order.timeWindow.end}:00
                      </p>
                    </div>
                    <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                        order.priority === 'high' || order.priority === 'critical' 
                        ? 'bg-red-50 text-red-700 border-red-100' 
                        : 'bg-slate-50 text-slate-500 border-slate-100'
                    }`}>
                        {order.priority}
                    </div>
                  </div>
                  
                  <div className="space-y-1.5 mb-3">
                    <div className="text-xs text-slate-600 flex items-start gap-1.5 bg-slate-50 p-1.5 rounded">
                        <MapPin size={12} className="mt-0.5 shrink-0 text-slate-400"/>
                        <span className="italic">{order.addressText || 'Sin dirección especificada'}</span>
                    </div>
                    {order.suggestedPosition && (
                        <div className="text-xs text-emerald-600 flex items-center gap-1.5 bg-emerald-50 p-1 rounded border border-emerald-100">
                            <Crosshair size={12} />
                            <span>Coordenadas GPS validadas</span>
                        </div>
                    )}
                    <div className="flex gap-2 text-xs text-slate-500">
                        <span>{order.demandWeight}kg</span>
                        <span>•</span>
                        <span>{order.demandVolume}m³</span>
                    </div>
                  </div>

                  <div className="flex gap-2 mt-2">
                    <button 
                       onClick={() => onActivatePlacement(order)}
                       className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 text-white py-2 rounded-lg text-xs font-bold hover:bg-indigo-700 transition-colors shadow-sm"
                    >
                        <Locate size={14} /> {order.suggestedPosition ? 'Confirmar Ubicación' : 'Ubicar en Mapa'}
                    </button>
                    <button 
                       onClick={() => onDeleteOrder(order.id)}
                       className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                        <Trash2 size={16} />
                    </button>
                  </div>
               </div>
             ))
           )}
        </div>

        {/* Action Footer */}
        <div className="p-4 bg-white border-t border-slate-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
          <button 
            onClick={() => setIsFormOpen(true)}
            className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all"
          >
            <FilePlus size={20} /> Registrar Nueva Solicitud Manual
          </button>
        </div>
      </div>

      {/* Professional Entry Form Modal */}
      {isFormOpen && (
        <div className="absolute inset-0 z-[1200] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 pointer-events-auto">
           <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
              <div className="bg-indigo-900 p-6 text-white shrink-0 relative overflow-hidden">
                 {/* Background decoration */}
                 <div className="absolute -right-4 -top-4 opacity-10">
                    <Box size={120} />
                 </div>
                 <h3 className="text-xl font-bold mb-1 relative z-10">Nueva Orden de Servicio</h3>
                 <p className="text-indigo-200 text-sm relative z-10">Formulario de Registro de Pedido</p>
                 <button 
                    onClick={() => setIsFormOpen(false)}
                    className="absolute top-4 right-4 p-1.5 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-20"
                 >
                    <X size={20} />
                 </button>
              </div>
              
              <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto custom-scrollbar">
                 {/* Location Section - With Geocoding */}
                 <div className="space-y-3 border border-slate-200 bg-slate-50 rounded-xl p-3">
                     <label className="block text-xs font-bold text-slate-700 uppercase">Dirección de Entrega</label>
                     
                     <div className="relative z-50">
                        <div className="flex gap-1">
                           <div className="relative flex-1">
                              <MapPin size={16} className="absolute left-3 top-3 text-slate-400 z-10" />
                              <input 
                                type="text"
                                required
                                className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                                placeholder="Buscar dirección (Ej. Av. Libertador 1234)"
                                value={newOrder.addressText}
                                onChange={e => setNewOrder({...newOrder, addressText: e.target.value})}
                                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearchAddress())}
                              />
                           </div>
                           <button 
                             type="button"
                             onClick={handleSearchAddress}
                             className="px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
                             disabled={isSearchingAddress}
                           >
                              {isSearchingAddress ? <Loader2 size={18} className="animate-spin"/> : <Search size={18} />}
                           </button>
                        </div>

                        {/* Search Results Dropdown */}
                        {showDropdown && searchResults.length > 0 && (
                           <ul className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-xl border border-slate-200 max-h-48 overflow-y-auto divide-y divide-slate-100">
                              {searchResults.map((result, idx) => (
                                 <li 
                                   key={idx}
                                   onClick={() => handleSelectAddress(result)}
                                   className="p-2 text-xs hover:bg-indigo-50 cursor-pointer text-slate-700 flex items-start gap-2"
                                 >
                                    <MapPin size={12} className="mt-0.5 shrink-0 text-indigo-500" />
                                    <span>{result.display_name}</span>
                                 </li>
                              ))}
                           </ul>
                        )}
                     </div>
                     
                     <div className="h-48 w-full rounded-lg overflow-hidden border border-slate-300 shadow-inner relative">
                        <MapContainer 
                           center={[DEFAULT_CENTER.lat, DEFAULT_CENTER.lng]} 
                           zoom={13} 
                           style={{ height: '100%', width: '100%' }}
                        >
                           <TileLayer
                              attribution='&copy; OpenStreetMap'
                              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                           />
                           <FormLocationPicker position={gpsPosition} setPosition={(p) => {
                              setGpsPosition(p);
                              setHasGps(true);
                           }} />
                        </MapContainer>
                        
                        <button
                           type="button"
                           onClick={handleLocateMe}
                           className="absolute bottom-2 right-2 z-[1000] bg-white text-slate-700 p-2 rounded shadow-md hover:bg-slate-50 border border-slate-200 text-xs font-bold flex items-center gap-1"
                        >
                           {isLocating ? <span className="animate-spin">⌛</span> : <Crosshair size={14}/>} 
                           Usar GPS Actual
                        </button>
                     </div>
                     <p className="text-[10px] text-center text-slate-500">
                        {hasGps 
                          ? <span className="text-emerald-600 font-bold">✅ Coordenadas validadas.</span> 
                          : "ℹ️ Busca una dirección o usa el mapa para fijar el punto exacto."}
                     </p>
                 </div>

                 {/* Standard Fields */}
                 <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Cliente / Razón Social</label>
                        <div className="relative">
                           <User size={16} className="absolute left-3 top-3 text-slate-400" />
                           <input 
                             required
                             type="text" 
                             className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                             placeholder="Nombre del Cliente"
                             value={newOrder.name}
                             onChange={e => setNewOrder({...newOrder, name: e.target.value})}
                           />
                        </div>
                    </div>

                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Contacto / Teléfono</label>
                        <div className="relative">
                           <Phone size={16} className="absolute left-3 top-3 text-slate-400" />
                           <input 
                             type="text" 
                             className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                             placeholder="+56 9 ..."
                             value={newOrder.contactInfo}
                             onChange={e => setNewOrder({...newOrder, contactInfo: e.target.value})}
                           />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ventana Inicio</label>
                        <div className="relative">
                            <Clock size={14} className="absolute left-3 top-3 text-slate-400" />
                            <input 
                                type="number" min="0" max="23"
                                className="w-full pl-8 pr-2 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none"
                                value={newOrder.timeWindow?.start}
                                onChange={e => setNewOrder({...newOrder, timeWindow: { ...newOrder.timeWindow!, start: parseInt(e.target.value) }})}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ventana Fin</label>
                        <div className="relative">
                            <Clock size={14} className="absolute left-3 top-3 text-slate-400" />
                            <input 
                                type="number" min="0" max="23"
                                className="w-full pl-8 pr-2 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none"
                                value={newOrder.timeWindow?.end}
                                onChange={e => setNewOrder({...newOrder, timeWindow: { ...newOrder.timeWindow!, end: parseInt(e.target.value) }})}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Peso (kg)</label>
                        <input 
                            type="number"
                            className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none"
                            value={newOrder.demandWeight}
                            onChange={e => setNewOrder({...newOrder, demandWeight: parseFloat(e.target.value)})}
                        />
                    </div>
                    
                    <div className="col-span-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Requerimientos Especiales</label>
                        <div className="flex flex-wrap gap-2">
                            {AVAILABLE_SKILLS.slice(0, 4).map(skill => (
                                <button
                                    key={skill}
                                    type="button"
                                    onClick={() => toggleSkill(skill)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                                        newOrder.requiredSkills?.includes(skill)
                                        ? 'bg-slate-800 text-white border-slate-800'
                                        : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                                    }`}
                                >
                                    {skill}
                                </button>
                            ))}
                        </div>
                    </div>

                 </div>

                 <div className="pt-4">
                    <button 
                        type="submit"
                        className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:shadow-xl transition-all flex items-center justify-center gap-2"
                    >
                        Confirmar Orden de Servicio
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}
    </div>
  );
};

export default OrderInbox;
