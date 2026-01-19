
import React, { useState, useRef, useEffect } from 'react';
import { Send, Image as ImageIcon, Wand2, Download, Save, Edit3, X, Sparkles, Key, AlertCircle, Lock, Plus, Upload } from 'lucide-react';
import { Character, Message } from '../types';
import { generateCharacterImage, editCharacterImage, swapFaceWithCharacter, generateScenePrompt } from '../services/geminiService';
import { ImageSkeleton } from './Skeleton';

interface ChatViewProps {
  character: Character;
  messages: Message[];
  onSendMessage: (msg: Message) => void;
  onSaveToGallery: (imageUrl: string, prompt: string) => void;
}

const ChatView: React.FC<ChatViewProps> = ({ character, messages, onSendMessage, onSaveToGallery }) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [editingImage, setEditingImage] = useState<{ id: string, url: string } | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !uploadedImage) || isLoading) return;

    setError(null);
    const userPrompt = input || (uploadedImage ? "Bu fotoğraftaki kişiyi ben yap" : "");
    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: userPrompt,
      timestamp: Date.now(),
    };
    onSendMessage(userMsg);
    setInput('');
    setIsLoading(true);

    try {
      let imageUrl: string;
      if (uploadedImage && character.avatarUrl) {
        // YÜZ DEĞİŞTİRME MODU
        imageUrl = await swapFaceWithCharacter(uploadedImage, character.avatarUrl, character, input);
        setUploadedImage(null);
      } else if (editingImage) {
        // DÜZENLEME MODU
        imageUrl = await editCharacterImage(userPrompt, editingImage.url, character);
        setEditingImage(null);
      } else {
        // NORMAL ÜRETİM MODU
        imageUrl = await generateCharacterImage(userPrompt, character, character.avatarUrl);
      }

      const characterMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'character',
        text: uploadedImage ? "Yüzünü fotoğrafa başarıyla aktardım!" : (editingImage ? "Görseli senin için güncelledim." : `Sahne hazırlandı: "${userPrompt}"`),
        imageUrl,
        timestamp: Date.now(),
      };
      onSendMessage(characterMsg);
    } catch (err: any) {
      console.error(err);
      if (err.message === "API_KEY_EXPIRED") {
        setError("API Anahtarı geçersiz veya yetkisiz. Lütfen anahtarı tazeleyin.");
      } else {
        setError("İşlem sırasında bir hata oluştu.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-zinc-950/20">
      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8" ref={scrollRef}>
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6">
            <div className="relative">
              <div className="w-24 h-24 rounded-[2rem] bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center shadow-2xl shadow-indigo-500/5">
                {character.avatarUrl ? (
                  <img src={character.avatarUrl} className="w-full h-full object-cover rounded-[2rem]" />
                ) : (
                  <Sparkles className="text-indigo-400" size={40} />
                )}
              </div>
              <div className="absolute -bottom-2 -right-2 bg-indigo-600 rounded-full p-1.5 border-4 border-zinc-950 shadow-xl" title="Yüz Kimliği Kilitlendi">
                <Lock size={12} className="text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-2">Merhaba, Ben {character.name}</h3>
              <p className="text-zinc-500 max-w-sm mx-auto text-sm leading-relaxed">
                İster hayalindeki sahneyi yaz, ister bir fotoğraf yükle. Yüklediğin fotoğraftaki yüzü saniyeler içinde benim yüzümle değiştirebilirim!
              </p>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-4 duration-500`}>
            <div className={`max-w-[90%] sm:max-w-lg flex flex-col gap-3 ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
              <div className={`px-4 py-3 rounded-2xl text-[13px] leading-relaxed shadow-sm ${msg.sender === 'user'
                ? 'bg-indigo-600 text-white font-medium shadow-indigo-600/10'
                : 'glass text-zinc-300'
                }`}>
                {msg.text}
              </div>

              {msg.imageUrl && (
                <div className="relative group rounded-2xl overflow-hidden border border-white/5 bg-zinc-900 shadow-2xl">
                  <img src={msg.imageUrl} alt="Generated Scene" className="w-full h-auto object-cover max-h-[500px]" />
                  <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => onSaveToGallery(msg.imageUrl!, msg.text)}
                      className="p-2 bg-black/60 hover:bg-black/80 rounded-xl text-white backdrop-blur-md transition-all border border-white/10"
                      title="Galeriye Kaydet"
                    >
                      <Save size={16} />
                    </button>
                    <button
                      onClick={() => {
                        setEditingImage({ id: msg.id, url: msg.imageUrl! });
                        setInput("Bu görseli şöyle değiştir: ");
                      }}
                      className="p-2 bg-indigo-600/80 hover:bg-indigo-600 rounded-xl text-white backdrop-blur-md transition-all border border-indigo-400/20"
                      title="Bu Görseli Düzenle"
                    >
                      <Edit3 size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="w-full max-w-md">
              <ImageSkeleton />
            </div>
          </div>
        )}

        {error && (
          <div className="flex justify-center">
            <div className="glass px-6 py-4 rounded-2xl border border-red-500/20 text-red-400 text-sm flex flex-col items-center gap-4 max-w-md text-center">
              <div className="flex items-center gap-2">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
              {error.includes("API") && (
                <button
                  onClick={() => window.aistudio.openSelectKey()}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2"
                >
                  <Key size={14} />
                  Anahtarı Yenile
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="p-3 sm:p-6 bg-zinc-950/40 border-t border-white/5 backdrop-blur-md">
        <div className="max-w-4xl mx-auto space-y-3 sm:space-y-4">

          {(editingImage || uploadedImage) && (
            <div className="flex items-center justify-between p-2 sm:p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 animate-in zoom-in-95">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg border border-white/10 overflow-hidden shadow-lg relative shrink-0">
                  <img src={editingImage?.url || uploadedImage!} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-indigo-600/20 flex items-center justify-center">
                    <Sparkles size={12} className="text-white" />
                  </div>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[9px] sm:text-[10px] font-bold text-indigo-400 uppercase tracking-widest truncate">
                    {uploadedImage ? 'Face Swap' : 'Image Edit'}
                  </span>
                  <span className="text-[10px] sm:text-xs text-zinc-400 truncate hidden sm:block">
                    {uploadedImage ? 'Fotoğraftaki yüz senin karakterinle değişecek' : 'Seçili görsel manipüle edilecek'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => { setEditingImage(null); setUploadedImage(null); }}
                className="p-1.5 sm:p-2 hover:bg-white/5 rounded-full transition-colors text-zinc-500 hover:text-white shrink-0"
              >
                <X size={16} className="sm:w-[18px] sm:h-[18px]" />
              </button>
            </div>
          )}

          <div className="relative group flex items-center gap-2 sm:gap-3">
            <div className="relative flex-1">
              <div className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-indigo-400 transition-colors">
                <ImageIcon size={18} className="sm:w-5 sm:h-5" />
              </div>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={uploadedImage ? "Not ekle..." : (editingImage ? "Ne değişsin?" : "Sahne hayal et...")}
                className="w-full bg-white/5 border border-white/10 rounded-xl sm:rounded-2xl py-3 sm:py-4.5 pl-10 sm:pl-14 pr-14 sm:pr-20 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all text-sm glass"
              />
              <button
                onClick={handleSend}
                disabled={(!input.trim() && !uploadedImage) || isLoading}
                className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 p-2 sm:p-2.5 rounded-lg sm:rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 transition-all text-white shadow-lg shadow-indigo-600/20"
              >
                {isLoading ? <Wand2 size={18} className="animate-spin sm:w-5 sm:h-5" /> : <Send size={18} className="sm:w-5 sm:h-5" />}
              </button>
            </div>

            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-400 hover:text-indigo-400 transition-all shrink-0 shadow-xl"
              title="Fotoğraf Yükle (Face Swap)"
            >
              <Upload size={18} className="sm:w-5 sm:h-5" />
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />
          </div>

          <div className="flex items-center gap-4 px-2">
            <div className="flex items-center gap-2 text-indigo-400/70">
              <Lock size={12} />
              <span className="text-[10px] font-bold uppercase tracking-widest">Identity Lock: Active</span>
            </div>
            <div className="flex-1 h-px bg-white/5"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatView;
