export interface Variation {
  id: string;
  prompt: string;
  imageUrl: string | null;
  error: string | null;
}

export interface OriginalImage {
  id: string;
  file: File;
  base64: string;
  variations: Variation[];
}

export interface SourceImage {
  id: string;
  file: File;
  base64: string;
}