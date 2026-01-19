
import React, { useState, useEffect } from 'react';
import { MessageSquare, LayoutGrid, UserCircle2, Plus, Settings, Key, AlertCircle } from 'lucide-react';
import Sidebar from './components/Sidebar';
import CharacterEditor from './components/CharacterEditor';
import ChatView from './components/ChatView';
import GalleryView from './components/GalleryView';
import { Character, Message, GalleryItem } from './types';

const App: React.FC = () => {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [activeCharId, setActiveCharId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'gallery' | 'editor'>('editor');
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

  // Check for API Key on mount
  useEffect(() => {
    const checkKey = async () => {
      // Check if aistudio API is available (only in AI Studio environment)
      if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(selected);
      } else {
        // If not in AI Studio environment, assume we have a key (fallback mode)
        setHasApiKey(true);
      }
    };
    checkKey();
  }, []);

  // Persistence logic
  useEffect(() => {
    try {
      const savedChars = localStorage.getItem('persona_lab_chars');
      const savedMsgs = localStorage.getItem('persona_lab_msgs');
      const savedGallery = localStorage.getItem('persona_lab_gallery');

      if (savedChars) setCharacters(JSON.parse(savedChars));
      if (savedMsgs) setMessages(JSON.parse(savedMsgs));
      if (savedGallery) setGallery(JSON.parse(savedGallery));
    } catch (e) {
      console.error('Failed to load from localStorage:', e);
    }
  }, []);

  useEffect(() => {
    try {
      // Strip large base64 avatars from characters to save space (they can be regenerated)
      const charsToSave = characters.map(c => ({
        ...c,
        avatarUrl: c.avatarUrl?.startsWith('data:') ? undefined : c.avatarUrl
      }));

      // Limit messages per character to last 20 (without image data)
      const msgsToSave: Record<string, any[]> = {};
      Object.entries(messages).forEach(([charId, msgs]: [string, Message[]]) => {
        msgsToSave[charId] = (msgs || []).slice(-20).map(m => ({
          ...m,
          imageUrl: m.imageUrl?.startsWith('data:') ? '[generated]' : m.imageUrl
        }));
      });

      // Limit gallery to last 50 items (without image data)
      const galleryToSave = gallery.slice(-50).map(g => ({
        ...g,
        imageUrl: g.imageUrl?.startsWith('data:') ? '[generated]' : g.imageUrl
      }));

      localStorage.setItem('persona_lab_chars', JSON.stringify(charsToSave));
      localStorage.setItem('persona_lab_msgs', JSON.stringify(msgsToSave));
      localStorage.setItem('persona_lab_gallery', JSON.stringify(galleryToSave));
    } catch (e: any) {
      console.warn('LocalStorage quota exceeded, clearing old data...', e);
      // On quota error, try to clear and save minimal data
      try {
        localStorage.removeItem('persona_lab_msgs');
        localStorage.removeItem('persona_lab_gallery');
        localStorage.setItem('persona_lab_chars', JSON.stringify(
          characters.map(c => ({ ...c, avatarUrl: undefined }))
        ));
      } catch (e2) {
        console.error('Failed to save even minimal data:', e2);
      }
    }
  }, [characters, messages, gallery]);

  const handleOpenKeySelector = async () => {
    if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
      await window.aistudio.openSelectKey();
    }
    setHasApiKey(true); // Assume success per instructions
  };

  const activeCharacter = characters.find(c => c.id === activeCharId) || null;

  const handleSaveCharacter = (charData: Partial<Character>) => {
    if (activeCharacter) {
      setCharacters(prev => prev.map(c => c.id === activeCharId ? { ...c, ...charData } as Character : c));
    } else {
      const newChar: Character = {
        id: Date.now().toString(),
        name: charData.name || 'İsimsiz',
        description: charData.description || '',
        avatarUrl: charData.avatarUrl,
        physical: charData.physical || {},
        style: charData.style || {},
        rawJson: charData.rawJson || '{}',
        createdAt: Date.now(),
      };
      setCharacters(prev => [newChar, ...prev]);
      setActiveCharId(newChar.id);
    }
    setActiveTab('chat');
    setIsCreating(false);
  };

  // If we haven't checked for the key yet, show a clean loader
  if (hasApiKey === null) {
    return <div className="h-screen w-screen bg-[#0c0c0e] flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
    </div>;
  }

  // If no key is selected, show mandatory selection screen
  if (!hasApiKey) {
    return (
      <div className="h-screen w-screen bg-[#0c0c0e] flex items-center justify-center p-6">
        <div className="max-w-md w-full glass p-8 rounded-[2.5rem] border border-white/10 text-center space-y-8 shadow-2xl">
          <div className="mx-auto w-20 h-20 bg-indigo-600/10 border border-indigo-500/20 rounded-3xl flex items-center justify-center">
            <Key className="text-indigo-400" size={40} />
          </div>
          <div className="space-y-4">
            <h1 className="text-3xl font-bold tracking-tight">Nanobanana Pro'ya Hoş Geldin</h1>
            <p className="text-zinc-400 leading-relaxed">
              Yüksek kaliteli görsel üretimi ve Nanobanana Pro (Gemini 3 Pro Image) özelliklerini kullanmak için bir API anahtarı seçmelisin.
            </p>
            <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl flex items-start gap-3 text-left">
              <AlertCircle className="text-amber-400 shrink-0 mt-0.5" size={18} />
              <p className="text-xs text-amber-200/80 leading-relaxed">
                Lütfen ücretli bir GCP projesine bağlı bir API anahtarı seçtiğinden emin ol.
                <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="ml-1 text-amber-400 underline hover:text-amber-300">Faturalandırma Dokümanı</a>
              </p>
            </div>
          </div>
          <button
            onClick={handleOpenKeySelector}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 rounded-2xl font-bold text-lg transition-all shadow-xl shadow-indigo-600/30 active:scale-95 flex items-center justify-center gap-3"
          >
            <Key size={20} />
            API Anahtarı Seç
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen bg-[#0c0c0e] text-zinc-100 overflow-hidden">
      <Sidebar
        characters={characters}
        activeId={activeCharId}
        onSelect={(id) => { setActiveCharId(id); setIsCreating(false); setActiveTab('chat'); }}
        onAddNew={() => { setIsCreating(true); setActiveCharId(null); setActiveTab('editor'); }}
        onDelete={(id) => {
          setCharacters(prev => prev.filter(c => c.id !== id));
          if (activeCharId === id) setActiveCharId(null);
        }}
      />

      <main className="flex-1 flex flex-col min-w-0 relative">
        {!activeCharacter && !isCreating ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
            <div className="relative mb-10">
              <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full"></div>
              <div className="relative w-32 h-32 rounded-[2.5rem] bg-zinc-900 border border-white/10 flex items-center justify-center shadow-2xl">
                <UserCircle2 size={64} className="text-zinc-600" strokeWidth={1} />
              </div>
            </div>
            <h2 className="text-4xl font-extrabold mb-4 tracking-tight">PersonaCraft Pro</h2>
            <p className="text-zinc-500 max-w-sm mb-10 leading-relaxed text-lg">
              Nanobanana Pro ile detaylı karakterler yaratın ve onları en gerçekçi halleriyle canlandırın.
            </p>
            <button
              onClick={() => { setIsCreating(true); setActiveTab('editor'); }}
              className="flex items-center gap-3 px-10 py-4 bg-indigo-600 hover:bg-indigo-500 rounded-2xl font-bold text-lg transition-all shadow-2xl shadow-indigo-600/30 active:scale-95"
            >
              <Plus size={24} />
              Yeni Persona Oluştur
            </button>
          </div>
        ) : (
          <>
            <header className="h-16 sm:h-20 border-b border-white/5 flex items-center justify-between px-4 sm:px-8 bg-zinc-950/40 backdrop-blur-2xl z-20">
              <div className="flex items-center gap-2 sm:gap-4 ml-12 lg:ml-0">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                  <UserCircle2 size={18} className="sm:w-[22px] sm:h-[22px]" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-bold text-sm sm:text-lg leading-tight truncate">{activeCharacter?.name || 'Yeni Tasarım'}</h2>
                  <p className="text-[9px] sm:text-[10px] text-zinc-500 uppercase tracking-widest font-bold hidden sm:block">Pro Modül: {activeTab === 'editor' ? 'Schema Editör' : activeTab === 'chat' ? 'Vizüalizasyon' : 'Arşiv'}</p>
                </div>
              </div>

              <div className="flex items-center gap-0.5 sm:gap-1 bg-white/5 p-1 sm:p-1.5 rounded-xl sm:rounded-2xl border border-white/5 shadow-inner">
                {[
                  { id: 'chat', label: 'Sohbet', icon: MessageSquare },
                  { id: 'gallery', label: 'Galeri', icon: LayoutGrid },
                  { id: 'editor', label: 'Editör', icon: Settings }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-1 sm:gap-2 px-2.5 sm:px-5 py-2 sm:py-2.5 rounded-lg sm:rounded-xl text-xs font-bold transition-all ${activeTab === tab.id ? 'bg-indigo-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                  >
                    <tab.icon size={16} />
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                ))}
              </div>
              <div className="w-8 sm:w-10 flex items-center justify-end">
                <button
                  onClick={() => window.aistudio && window.aistudio.openSelectKey()}
                  title="API Anahtarını Değiştir"
                  className="p-1.5 sm:p-2 rounded-lg hover:bg-white/5 text-zinc-600 hover:text-indigo-400 transition-colors"
                >
                  <Key size={16} className="sm:w-[18px] sm:h-[18px]" />
                </button>
              </div>
            </header>

            <div className="flex-1 overflow-hidden">
              {activeTab === 'editor' && <CharacterEditor onSave={handleSaveCharacter} initialData={activeCharacter} />}
              {activeTab === 'chat' && activeCharacter && (
                <ChatView
                  character={activeCharacter}
                  messages={messages[activeCharId!] || []}
                  onSendMessage={(msg) => setMessages(prev => ({ ...prev, [activeCharId!]: [...(prev[activeCharId!] || []), msg] }))}
                  onSaveToGallery={(imageUrl, prompt) => setGallery(prev => [{ id: Date.now().toString(), characterId: activeCharId!, imageUrl, prompt, timestamp: Date.now() }, ...prev])}
                />
              )}
              {activeTab === 'gallery' && (
                <GalleryView
                  items={gallery.filter(i => i.characterId === activeCharId)}
                  onDelete={(id) => setGallery(prev => prev.filter(i => i.id !== id))}
                />
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default App;
