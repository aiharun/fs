
import React, { useState, useEffect } from 'react';
import { Save, AlertCircle, Sparkles, Wand2, Braces, Info, Zap, MessageSquareText, FileJson } from 'lucide-react';
import { Character } from '../types';
import { generateCharacterImage, repairJson, convertPromptToSchema, generateCharacterPrompt } from '../services/geminiService';

interface CharacterEditorProps {
  onSave: (character: Partial<Character>) => void;
  initialData?: Character | null;
}

const DEFAULT_JSON = `{
  "name": "",
  "description": "",
  "physical": {
    "age": "",
    "ethnicity": "",
    "eyes": "",
    "hair": "",
    "build": "",
    "facialFeatures": "",
    "skin": ""
  },
  "style": {
    "clothing": "",
    "lighting": "",
    "quality": "hyper-realistic, 8k cinematic photography, macro details",
    "atmosphere": ""
  }
}`;

const CharacterEditor: React.FC<CharacterEditorProps> = ({ onSave, initialData }) => {
  const [mode, setMode] = useState<'json' | 'prompt'>('prompt');
  const [jsonText, setJsonText] = useState(initialData?.rawJson || DEFAULT_JSON);
  const [promptInput, setPromptInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isFixing, setIsFixing] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialData?.avatarUrl || null);

  useEffect(() => {
    if (initialData) {
      setJsonText(initialData.rawJson);
      setPreviewUrl(initialData.avatarUrl || null);
      setMode('json');
    } else {
      setJsonText(DEFAULT_JSON);
      setPreviewUrl(null);
      setPromptInput('');
      setMode('prompt');
    }
  }, [initialData]);

  const handleFormat = () => {
    try {
      const obj = JSON.parse(jsonText);
      setJsonText(JSON.stringify(obj, null, 2));
      setError(null);
    } catch (e) {
      setError("Formatlamak için geçerli bir JSON olmalı.");
    }
  };

  const handleAutoFix = async () => {
    setIsFixing(true);
    setError(null);
    try {
      const fixed = await repairJson(jsonText);
      setJsonText(fixed);
      try {
        const obj = JSON.parse(fixed);
        setJsonText(JSON.stringify(obj, null, 2));
      } catch (e) { }
    } catch (e) {
      setError("Otomatik düzeltme başarısız oldu.");
    } finally {
      setIsFixing(false);
    }
  };

  const handlePromptConvert = async () => {
    if (!promptInput.trim()) return;
    setIsConverting(true);
    setError(null);
    try {
      const schema = await convertPromptToSchema(promptInput);
      setJsonText(schema);
      setMode('json');
      try {
        const obj = JSON.parse(schema);
        setJsonText(JSON.stringify(obj, null, 2));
      } catch (e) { }
    } catch (e) {
      setError("Prompt şemaya dönüştürülemedi.");
    } finally {
      setIsConverting(false);
    }
  };

  const validateAndParse = () => {
    try {
      const parsed = JSON.parse(jsonText);
      setError(null);
      return parsed;
    } catch (e) {
      setError("Geçersiz JSON formatı. Lütfen virgülleri ve tırnakları kontrol edin.");
      return null;
    }
  };

  const handlePreview = async () => {
    let characterData: any;
    let specificPrompt: string;

    if (mode === 'json') {
      characterData = validateAndParse();
      if (!characterData) return;
      specificPrompt = "posing for a high-end studio portrait, maintaining perfect core identity, ultra detailed skin and eyes";
    } else {
      if (!promptInput.trim()) {
        setError("Önizleme için önce karakterini tarif etmelisin.");
        return;
      }
      characterData = { name: "Character", physical: {}, style: {} };
      specificPrompt = `Create a hyper-realistic cinematic studio portrait based exactly on this character description: ${promptInput}. Focus on unique facial features, natural textures, and professional lighting. No AI-artifacts.`;
    }

    setIsPreviewing(true);
    setError(null);
    try {
      const url = await generateCharacterImage(specificPrompt, characterData);
      setPreviewUrl(url);
    } catch (err: any) {
      console.error(err);
      setError(err.message === "API_KEY_EXPIRED" ? "API Anahtarı geçersiz." : "Önizleme üretilirken bir sorun oluştu.");
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleSave = () => {
    const data = validateAndParse();
    if (!data) return;

    onSave({
      name: data.name || "Yeni Karakter",
      description: data.description || "",
      physical: data.physical || {},
      style: data.style || {},
      rawJson: jsonText,
      avatarUrl: previewUrl || undefined
    });
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full overflow-y-auto lg:overflow-hidden">
      <div className="flex-1 flex flex-col border-r border-white/5 bg-zinc-950">
        <div className="p-3 sm:p-4 border-b border-white/5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-zinc-900/30">
          <div className="flex items-center gap-2">
            <div className="flex bg-zinc-800/50 p-1 rounded-xl border border-white/5">
              <button
                onClick={() => setMode('prompt')}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${mode === 'prompt' ? 'bg-indigo-600 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                <MessageSquareText size={14} />
                <span className="hidden sm:inline">Düz Prompt</span>
                <span className="sm:hidden">Prompt</span>
              </button>
              <button
                onClick={() => setMode('json')}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${mode === 'json' ? 'bg-indigo-600 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                <FileJson size={14} />
                <span>JSON</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 justify-end">
            {mode === 'json' && (
              <>
                <button
                  onClick={async () => {
                    setIsGeneratingPrompt(true);
                    try {
                      const prompt = await generateCharacterPrompt();
                      const schema = await convertPromptToSchema(prompt);
                      setJsonText(schema);
                      try {
                        const obj = JSON.parse(schema);
                        setJsonText(JSON.stringify(obj, null, 2));
                      } catch (e) { }
                    } catch (e) {
                      setError("JSON şeması üretilemedi.");
                    } finally {
                      setIsGeneratingPrompt(false);
                    }
                  }}
                  disabled={isGeneratingPrompt}
                  className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold border border-purple-400/20 transition-all shadow-lg shadow-purple-600/20 ${isGeneratingPrompt ? 'opacity-50' : ''}`}
                >
                  {isGeneratingPrompt ? <Wand2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                  <span className="hidden sm:inline">{isGeneratingPrompt ? 'Üretiliyor...' : 'AI ile JSON Üret'}</span>
                  <span className="sm:hidden">{isGeneratingPrompt ? '...' : 'AI'}</span>
                </button>
                <button
                  onClick={handleAutoFix}
                  disabled={isFixing}
                  className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 text-xs font-bold border border-emerald-500/30 transition-all ${isFixing ? 'animate-pulse opacity-50' : ''}`}
                >
                  <Zap size={14} className={isFixing ? 'animate-spin' : ''} />
                  <span className="hidden sm:inline">{isFixing ? 'Düzeltiliyor...' : 'Sihirli Düzelt'}</span>
                </button>
                <button onClick={handleFormat} className="p-2 rounded-lg hover:bg-white/5 text-zinc-400 hover:text-white transition-colors">
                  <Braces size={16} />
                </button>
              </>
            )}
            <button
              onClick={handlePreview}
              disabled={isPreviewing || isConverting}
              className={`flex items-center gap-1.5 px-2 sm:px-4 py-1.5 rounded-lg text-sm font-medium transition-all disabled:opacity-50 ${mode === 'prompt' ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/30 hover:bg-indigo-600/20' : 'bg-zinc-800 hover:bg-zinc-700 text-white'}`}
            >
              <Wand2 size={16} />
              <span className="hidden sm:inline">{isPreviewing ? 'Üretiliyor...' : 'Hızlı Önizleme'}</span>
              <span className="sm:hidden">{isPreviewing ? '...' : 'Önizle'}</span>
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-bold transition-all shadow-lg shadow-indigo-600/20"
            >
              <Save size={16} />
              <span className="hidden sm:inline">Kaydet</span>
            </button>
          </div>
        </div>

        <div className="flex-1 relative overflow-hidden flex flex-col">
          {mode === 'json' ? (
            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              className="flex-1 bg-transparent border-none focus:ring-0 mono text-[13px] text-zinc-300 resize-none p-6 custom-scrollbar leading-relaxed"
              spellCheck={false}
              placeholder="Karakter özelliklerini JSON olarak tanımla..."
            />
          ) : (
            <div className="flex-1 p-6 flex flex-col gap-4">
              <div className="flex-1 relative">
                <textarea
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  className="w-full h-full bg-zinc-900/50 rounded-2xl border border-white/5 focus:ring-2 focus:ring-indigo-500/30 p-6 pb-28 text-sm text-zinc-300 resize-none leading-relaxed placeholder:text-zinc-600 transition-all"
                  placeholder="Karakterini doğal bir dille anlat... (Örn: 25 yaşında, yeşil gözlü, kızıl saçlı, deri ceketli bir ajan.)"
                  spellCheck={false}
                />
                <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-3">
                  <button
                    onClick={async () => {
                      setIsGeneratingPrompt(true);
                      try {
                        const prompt = await generateCharacterPrompt();
                        setPromptInput(prompt);
                      } catch (e) {
                        setError("Prompt üretilemedi.");
                      } finally {
                        setIsGeneratingPrompt(false);
                      }
                    }}
                    disabled={isGeneratingPrompt}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold transition-all shadow-xl shadow-purple-600/20 disabled:opacity-50 border border-purple-400/20"
                  >
                    {isGeneratingPrompt ? <Wand2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                    {isGeneratingPrompt ? 'Üretiliyor...' : 'AI ile Prompt Üret'}
                  </button>
                  <div className="flex flex-col items-end gap-3">
                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest bg-zinc-950 px-2 py-1 rounded-md border border-white/5">Önce Önizleme Yapın</p>
                    <button
                      onClick={handlePromptConvert}
                      disabled={isConverting || !promptInput.trim()}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold transition-all shadow-xl disabled:opacity-50 border border-white/10"
                    >
                      {isConverting ? <Zap size={14} className="animate-spin" /> : <Sparkles size={14} />}
                      {isConverting ? 'Şema Üretiliyor...' : 'Şemaya Dönüştür (JSON)'}
                    </button>
                  </div>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-indigo-600/5 border border-indigo-500/10">
                <p className="text-xs text-indigo-300 leading-relaxed">
                  İpucu: "Hızlı Önizleme" ile karakterinizin genel hatlarını görün. Beğendiğiniz bir sonuç aldığınızda "Şemaya Dönüştür" diyerek tüm detayları (saç, göz, stil) JSON yapısına aktarın.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center justify-between backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 z-10">
              <div className="flex items-center gap-3">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
              {mode === 'json' && <button onClick={handleAutoFix} className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 rounded-lg font-bold border border-red-500/30 transition-all">Hemen Düzelt</button>}
            </div>
          )}
        </div>
      </div>

      <div className="w-full lg:w-96 flex flex-col bg-zinc-900/20 backdrop-blur-md">
        <div className="p-4 border-b border-white/5 bg-zinc-900/30">
          <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Görsel Profil</h3>
        </div>

        <div className="p-6 flex flex-col gap-6">
          <div className="relative group aspect-square rounded-2xl overflow-hidden border border-white/10 bg-zinc-950 shadow-2xl">
            {isPreviewing ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                <div className="w-12 h-12 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
                <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest text-center px-4">Persona Kimliği<br />Oluşturuluyor</span>
              </div>
            ) : previewUrl ? (
              <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-700">
                <Sparkles size={48} strokeWidth={1} className="mb-2 opacity-20" />
                <p className="text-xs font-medium">Henüz bir görsel yok</p>
              </div>
            )}
          </div>
          <div className="p-4 rounded-xl glass space-y-3">
            <div className="flex items-center gap-2 text-indigo-400">
              <Info size={14} />
              <span className="text-[11px] font-bold uppercase tracking-wider">Kimlik Kilidi</span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Önizlemede gördüğünüz bu yüz, sohbetlerinizde kilitli kalacak olan ana referans görseldir. Karakterinizi kaydettiğinizde bu kimlik sabitlenir.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CharacterEditor;
