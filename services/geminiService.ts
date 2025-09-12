
import { GoogleGenAI, Modality, GenerateContentResponse } from "@google/genai";

// Ensure the API key is available, but handle it gracefully if not.
if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set. Please set it in your environment.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const model = 'gemini-2.5-flash-image-preview';

const handleApiError = (error: unknown): never => {
  console.error("Error calling Gemini API:", error);
  if (error instanceof Error) {
    if (error.message.includes('API key not valid')) {
      throw new Error('A chave de API fornecida não é válida. Verifique suas credenciais.');
    }
    if (error.message.includes('quota')) {
      throw new Error('A cota da API foi excedida. Por favor, tente novamente mais tarde.');
    }
  }
  throw new Error('Falha na comunicação com a IA. Por favor, tente novamente.');
};

const extractImageFromResponse = (response: GenerateContentResponse): string => {
  if (response.candidates && response.candidates.length > 0) {
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
        return part.inlineData.data; // Return the base64 string of the generated image
      }
    }
  }
  throw new Error('Nenhuma imagem foi gerada na resposta da IA.');
};

export async function generateIllustration(base64Image: string, mimeType: string, prompt: string): Promise<string> {
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType: mimeType } },
          { text: prompt },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });
    return extractImageFromResponse(response);
  } catch (error) {
    handleApiError(error);
  }
}

export async function generateGroupPhoto(sourceImages: { base64: string, mimeType: string }[], prompt: string): Promise<string> {
  try {
    const imageParts = sourceImages.map(img => ({
      inlineData: { data: img.base64, mimeType: img.mimeType }
    }));

    const fullPrompt = `A partir das imagens fornecidas, crie uma única foto de grupo realista e coesa que inclua todas as pessoas. O cenário e o estilo devem seguir esta instrução: '${prompt}'. Assegure-se de que as pessoas pareçam naturais juntas na mesma imagem.`;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [...imageParts, { text: fullPrompt }],
      },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });
    
    return extractImageFromResponse(response);
  } catch (error) {
    handleApiError(error);
  }
}