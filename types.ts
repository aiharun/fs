
// Extend Window interface to include aistudio API (optional, only available in AI Studio environment)
declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export interface CharacterPhysical {
  hair?: string;
  eyes?: string;
  age?: string;
  ethnicity?: string;
  build?: string;
  facialFeatures?: string;
  [key: string]: any;
}

export interface CharacterStyle {
  clothing?: string;
  lighting?: string;
  quality?: string;
  artStyle?: string;
  [key: string]: any;
}

export interface Character {
  id: string;
  name: string;
  description: string;
  avatarUrl?: string;
  physical: CharacterPhysical;
  style: CharacterStyle;
  rawJson: string;
  createdAt: number;
}

export interface Message {
  id: string;
  sender: 'user' | 'character';
  text: string;
  imageUrl?: string;
  timestamp: number;
  isImageRequest?: boolean;
}

export interface GalleryItem {
  id: string;
  characterId: string;
  imageUrl: string;
  prompt: string;
  timestamp: number;
}
