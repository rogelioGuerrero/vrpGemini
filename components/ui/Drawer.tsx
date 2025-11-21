
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  side?: 'left' | 'right';
  width?: string;
}

const Drawer: React.FC<DrawerProps> = ({ 
  isOpen, 
  onClose, 
  title, 
  children, 
  side = 'left',
  width = 'w-80' 
}) => {
  const [isVisible, setIsVisible] = useState(isOpen);

  // Handle animation timing
  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
    } else {
      const timer = setTimeout(() => setIsVisible(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isVisible && !isOpen) return null;

  // If on left side, we need to offset by 4rem (16) to clear the new Navigation Rail
  const sideClasses = side === 'left' ? 'left-16 border-r' : 'right-0 border-l';
  
  const translateClasses = side === 'left' 
    ? (isOpen ? 'translate-x-0' : '-translate-x-full') 
    : (isOpen ? 'translate-x-0' : 'translate-x-full');

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none overflow-hidden">
      {/* Backdrop (optional, only blocks clicks if open) */}
      <div 
        className={`absolute inset-0 bg-black/20 backdrop-blur-sm transition-opacity duration-300 pointer-events-auto
          ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <div 
        className={`absolute top-0 bottom-0 ${width} ${sideClasses} border-slate-200 bg-white shadow-2xl transform transition-transform duration-300 ease-in-out pointer-events-auto flex flex-col ${translateClasses}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50">
          <h2 className="font-bold text-slate-800 text-lg">{title}</h2>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-200 text-slate-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Drawer;
