
export interface DetectedObject {
  name: string;
  box_2d: [number, number, number, number]; // [ymin, xmin, ymax, xmax]
}

export interface LightingConfig {
  intensity: number;
  color: string;
  direction: 'Natural' | 'Dramatic' | 'Ambient' | 'Backlit' | 'Direct';
}

export interface ReferenceImage {
  id: string;
  url: string;
  type: RoomType;
  description: string;
}

export interface DesignProject {
  id: string;
  originalImage: string;
  editedImage?: string;
  prompt: string;
  timestamp: number;
  roomType: RoomType;
  analysis?: string;
  detectedObjects?: DetectedObject[];
  lighting?: LightingConfig;
  selectionReason?: string;
}

export enum RoomType {
  LIVING_ROOM = 'Living Room',
  KITCHEN = 'Kitchen',
  BEDROOM = 'Bedroom',
  BATHROOM = 'Bathroom',
  OUTDOOR = 'Outdoor',
  OFFICE = 'Office'
}

export type ImageSize = '1K' | '2K' | '4K';
export type AspectRatio = '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '9:16' | '16:9' | '21:9';

export interface GenerationState {
  isGenerating: boolean;
  error: string | null;
  progressMessage: string;
}

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}
