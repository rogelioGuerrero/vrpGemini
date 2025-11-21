
import React from 'react';
import { Settings, Map as MapIcon, Warehouse, MapPin, History, Inbox, LayoutDashboard, MousePointer2 } from 'lucide-react';

interface DraggableToolbarProps {
  onToggleSettings: () => void;
  isSettingsOpen: boolean;
  addMode: 'customer' | 'depot' | null;
  setAddMode: (mode: 'customer' | 'depot' | null) => void;
  onToggleHistory: () => void;
  onToggleInbox: () => void;
  pendingCount: number;
}

const NavItem = ({ 
  icon: Icon, 
  label, 
  active, 
  onClick, 
  badge 
}: { 
  icon: any, 
  label: string, 
  active?: boolean, 
  onClick: () => void,
  badge?: number
}) => (
  <button
    onClick={onClick}
    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all relative group ${
      active 
        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20' 
        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
    }`}
    title={label}
  >
    <Icon size={20} strokeWidth={2} />
    {badge !== undefined && badge > 0 && (
      <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-slate-900">
        {badge}
      </span>
    )}
    
    {/* Tooltip */}
    <div className="absolute left-14 bg-slate-800 text-white text-xs font-medium px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
      {label}
    </div>
  </button>
);

const ToolItem = ({
  icon: Icon,
  label,
  active,
  onClick,
  colorClass
}: {
  icon: any,
  label: string,
  active: boolean,
  onClick: () => void,
  colorClass: string
}) => (
  <button
    onClick={onClick}
    className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center transition-all relative group border-2 ${
      active 
        ? `bg-slate-800 border-${colorClass} text-${colorClass}` 
        : 'border-transparent text-slate-500 hover:bg-slate-800 hover:text-slate-300'
    }`}
    title={label}
  >
    <Icon size={18} />
    {/* Tooltip */}
    <div className="absolute left-14 bg-slate-800 text-white text-xs font-medium px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
      {label}
    </div>
  </button>
);

const DraggableToolbar: React.FC<DraggableToolbarProps> = ({
  onToggleSettings,
  isSettingsOpen,
  addMode,
  setAddMode,
  onToggleHistory,
  onToggleInbox,
  pendingCount
}) => {
  return (
    <div className="fixed left-0 top-0 h-full w-16 bg-slate-900 flex flex-col items-center py-6 z-[3000] border-r border-slate-800 shadow-2xl">
      
      {/* Brand Logo */}
      <div className="mb-8 w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-white font-black tracking-tighter shadow-lg shadow-indigo-900/50 cursor-default select-none">
        AI
      </div>

      {/* Main Navigation */}
      <div className="flex flex-col gap-3 w-full items-center">
        <NavItem 
          icon={LayoutDashboard} 
          label="Dashboard & Mapa" 
          active={!isSettingsOpen} // Simplified active state logic for demo
          onClick={() => {}} // Ideally this resets view
        />
        <NavItem 
          icon={Inbox} 
          label="Portal de Pedidos" 
          badge={pendingCount} 
          onClick={onToggleInbox} 
        />
        <NavItem 
          icon={History} 
          label="Historial" 
          onClick={onToggleHistory} 
        />
      </div>

      {/* Divider */}
      <div className="my-6 w-8 h-[1px] bg-slate-800" />

      {/* Tools Section */}
      <div className="flex flex-col gap-3 w-full items-center">
        <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Tools</p>
        
        <ToolItem 
          icon={MousePointer2}
          label="Navegar"
          active={addMode === null}
          onClick={() => setAddMode(null)}
          colorClass="slate-200"
        />

        <ToolItem 
          icon={Warehouse}
          label="Añadir Depósito"
          active={addMode === 'depot'}
          onClick={() => setAddMode(addMode === 'depot' ? null : 'depot')}
          colorClass="indigo-400"
        />

        <ToolItem 
          icon={MapPin}
          label="Añadir Cliente"
          active={addMode === 'customer'}
          onClick={() => setAddMode(addMode === 'customer' ? null : 'customer')}
          colorClass="emerald-400"
        />
      </div>

      {/* Bottom Section */}
      <div className="mt-auto flex flex-col gap-3 w-full items-center">
        <NavItem 
          icon={Settings} 
          label="Configuración" 
          active={isSettingsOpen} 
          onClick={onToggleSettings} 
        />
      </div>
    </div>
  );
};

export default DraggableToolbar;
