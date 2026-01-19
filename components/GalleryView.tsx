
import React from 'react';
import { Download, Trash2, Expand, ImageOff } from 'lucide-react';
import { GalleryItem } from '../types';

interface GalleryViewProps {
  items: GalleryItem[];
  onDelete: (id: string) => void;
}

const GalleryView: React.FC<GalleryViewProps> = ({ items, onDelete }) => {
  if (items.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-zinc-900/30">
        <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-6">
          <ImageOff size={48} className="text-zinc-700" strokeWidth={1} />
        </div>
        <h3 className="text-xl font-bold mb-2">Henüz kayıt yok</h3>
        <p className="text-zinc-500 max-w-xs">
          Sohbet sırasında beğendiğin görselleri galeriye kaydederek burada saklayabilirsin.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-zinc-900/30">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {items.map((item) => (
          <div key={item.id} className="group relative aspect-square rounded-2xl overflow-hidden border border-white/10 shadow-lg bg-black">
            <img src={item.imageUrl} alt={item.prompt} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all flex flex-col justify-end p-4">
              <p className="text-xs text-white/90 line-clamp-2 mb-3 font-medium">{item.prompt}</p>
              <div className="flex gap-2">
                <a 
                  href={item.imageUrl} 
                  download={`persona-${item.id}.png`}
                  className="flex-1 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white text-xs flex items-center justify-center gap-2 backdrop-blur-md transition-all"
                >
                  <Download size={14} />
                  İndir
                </a>
                <button 
                  onClick={() => onDelete(item.id)}
                  className="p-2 bg-red-500/20 hover:bg-red-500/40 text-red-400 rounded-lg transition-all border border-red-500/30"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            <button className="absolute top-2 right-2 p-2 rounded-full bg-black/40 text-white/70 hover:text-white opacity-0 group-hover:opacity-100 transition-all backdrop-blur-md">
              <Expand size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default GalleryView;
