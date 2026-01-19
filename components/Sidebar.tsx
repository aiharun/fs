
import React, { useState } from 'react';
import { UserPlus, User, Settings2, Trash2, Menu, X } from 'lucide-react';
import { Character } from '../types';

interface SidebarProps {
  characters: Character[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onAddNew: () => void;
  onDelete: (id: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ characters, activeId, onSelect, onAddNew, onDelete }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Mobile hamburger button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-3 rounded-xl bg-zinc-900 border border-white/10 text-white shadow-lg"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-30 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed lg:relative z-40 h-full border-r border-white/10 flex flex-col bg-zinc-950/95 lg:bg-zinc-950/50 backdrop-blur-xl
        w-72 lg:w-80
        transition-transform duration-300 ease-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="p-6 pt-16 lg:pt-6">
          <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            PersonaCraft AI
          </h1>
          <p className="text-xs text-zinc-500 mt-1 uppercase tracking-widest font-medium">Digital Persona Lab</p>
        </div>

        <div className="px-4 mb-4">
          <button
            onClick={() => { onAddNew(); setIsOpen(false); }}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 transition-all font-semibold text-sm shadow-lg shadow-indigo-600/20"
          >
            <UserPlus size={18} />
            <span>Yeni Karakter Oluştur</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar px-2">
          {characters.length === 0 ? (
            <div className="p-8 text-center text-zinc-600 flex flex-col items-center gap-3">
              <User size={32} strokeWidth={1} />
              <p className="text-sm">Henüz bir karakter oluşturmadınız.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {characters.map((char) => (
                <div
                  key={char.id}
                  onClick={() => { onSelect(char.id); setIsOpen(false); }}
                  className={`group flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ${activeId === char.id
                      ? 'bg-white/10 text-white shadow-inner'
                      : 'text-zinc-400 hover:bg-white/5'
                    }`}
                >
                  <div className="w-12 h-12 rounded-lg bg-zinc-800 flex items-center justify-center overflow-hidden border border-white/5 shrink-0">
                    {char.avatarUrl ? (
                      <img src={char.avatarUrl} alt={char.name} className="w-full h-full object-cover" />
                    ) : (
                      <User size={24} className="text-zinc-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm truncate">{char.name}</h3>
                    <p className="text-xs text-zinc-500 truncate">{char.description || 'Stil özeti yok'}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(char.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-2 hover:text-red-400 transition-opacity"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/5">
          <div className="flex items-center gap-3 p-3 rounded-xl text-zinc-500 hover:text-white cursor-pointer transition-colors text-sm">
            <Settings2 size={18} />
            <span>Ayarlar</span>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;

