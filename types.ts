export enum AppState {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}

export interface EnhancementConfig {
  denoise: boolean;
  deblur: boolean;
  clarity: boolean;
  customPrompt: string;
}

export interface GeneratedImage {
  originalData: string; // Base64
  processedData: string; // Base64
  mimeType: string;
}

export interface ProcessingError {
  message: string;
  details?: string;
}