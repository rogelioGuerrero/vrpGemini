
import React, { useMemo } from 'react';
import { OptimizationRecord } from '../types';
import { X, Calendar, TrendingUp, Map, Truck, ArrowRight, Trash2, RotateCcw, AlertCircle, MapPin } from 'lucide-react';

interface HistoryDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  history: OptimizationRecord[];
  onLoadRecord: (record: OptimizationRecord) => void;
  onDeleteRecord: (id: string) => void;
}

const HistoryDashboard: React.FC<HistoryDashboardProps> = ({
  isOpen,
  onClose,
  history,
  onLoadRecord,
  onDeleteRecord
}) => {
  if (!isOpen) return null;

  // KPI Calculations
  const stats = useMemo(() => {
    const totalPlans = history.length;
    const totalDistance = history.reduce((acc, curr) => acc + curr.summary.totalDistance, 0);
    const avgEfficiency = totalPlans > 0 ? (totalDistance / totalPlans) : 0;
    const totalCustomers = history.reduce((acc, curr) => acc + curr.summary.customerCount, 0);

    return { totalPlans, totalDistance, avgEfficiency, totalCustomers };
  }, [history]);

  const formatDate = (ts: number) => {
    return new Date(ts).toLocaleDateString('es-ES', { 
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' 
    });
  };

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4 sm:p-6 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-5xl h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200">
        
        {/* Header */}
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <Calendar className="text-indigo-600" /> 
              Historial de Optimizaciones
            </h2>
            <p className="text-sm text-slate-500">Registro y análisis de rutas generadas</p>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 bg-white border border-slate-200 rounded-full text-slate-500 hover:bg-red-50 hover:text-red-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Dashboard Content */}
        <div className="flex-1 overflow-y-auto bg-slate-50/50 p-6">
          
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Planes</span>
                <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Map size={16} />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-800">{stats.totalPlans}</div>
              <div className="text-xs text-slate-500 mt-1">Optimizaciones guardadas</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Km Totales</span>
                <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
                  <TrendingUp size={16} />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-800">{stats.totalDistance.toFixed(1)} <span className="text-sm font-normal text-slate-500">km</span></div>
              <div className="text-xs text-slate-500 mt-1">Distancia planificada acumulada</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Clientes</span>
                <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
                  <MapPin size={16} /> {/* Using default MapPin, assuming generic icon import is ok here as Lucide usage */}
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-800">{stats.totalCustomers}</div>
              <div className="text-xs text-slate-500 mt-1">Puntos de entrega visitados</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Promedio / Plan</span>
                <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
                  <Truck size={16} />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-800">{stats.avgEfficiency.toFixed(1)} <span className="text-sm font-normal text-slate-500">km</span></div>
              <div className="text-xs text-slate-500 mt-1">Media de distancia por optimización</div>
            </div>
          </div>

          {/* History Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-white">
              <h3 className="font-bold text-slate-800">Registro de Actividad</h3>
            </div>
            
            {history.length === 0 ? (
              <div className="p-12 text-center text-slate-400 flex flex-col items-center">
                <AlertCircle size={48} className="mb-4 text-slate-200" />
                <p>No hay historial disponible aún.</p>
                <p className="text-sm mt-2">Genera una ruta para verla aquí.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3">Fecha / Nombre</th>
                      <th className="px-6 py-3 text-center">Vehículos</th>
                      <th className="px-6 py-3 text-center">Clientes</th>
                      <th className="px-6 py-3 text-right">Distancia Total</th>
                      <th className="px-6 py-3 text-center">Estado</th>
                      <th className="px-6 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...history].reverse().map((record) => (
                      <tr key={record.id} className="hover:bg-slate-50 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-slate-800">{record.name}</div>
                          <div className="text-xs text-slate-400 font-mono">{formatDate(record.timestamp)}</div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="bg-indigo-50 text-indigo-700 py-1 px-2 rounded text-xs font-medium">
                            {record.summary.vehicleCount} uds
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center text-slate-600">
                          {record.summary.customerCount}
                        </td>
                        <td className="px-6 py-4 text-right font-mono text-slate-700">
                          {record.summary.totalDistance.toFixed(2)} km
                        </td>
                        <td className="px-6 py-4 text-center">
                          {record.summary.unassigned > 0 ? (
                             <span className="inline-flex items-center gap-1 text-amber-600 bg-amber-50 px-2 py-1 rounded text-xs">
                               <AlertCircle size={12}/> Incompleto
                             </span>
                          ) : (
                             <span className="inline-flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2 py-1 rounded text-xs">
                               <TrendingUp size={12}/> Óptimo
                             </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end items-center gap-2">
                            <button 
                              onClick={() => {
                                onLoadRecord(record);
                                onClose();
                              }}
                              className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700 transition-colors shadow-sm hover:shadow"
                            >
                              <RotateCcw size={14} /> Cargar
                            </button>
                            <button 
                              onClick={() => onDeleteRecord(record.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Eliminar registro"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        
        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-400 flex justify-between">
           <span>Almacenamiento local en navegador.</span>
           <span>AGTI SA Planner v2.0 MDVRP</span>
        </div>
      </div>
    </div>
  );
};

export default HistoryDashboard;
