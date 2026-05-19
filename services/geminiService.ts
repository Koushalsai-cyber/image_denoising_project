import { GoogleGenAI } from "@google/genai";
import { EnhancementConfig } from "../types";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;


// Initialize the client
const ai = new GoogleGenAI({ apiKey: API_KEY });

const MODEL_NAME = 'gemini-2.5-flash-image';

export const enhanceImage = async (
  base64Image: string,
  mimeType: string,
  config: EnhancementConfig
): Promise<string> => {
  if (!API_KEY) {
    throw new Error("API Key is missing. Please check your environment configuration.");
  }

  // Construct a prompt based on the user's config
  const keywords = [];
  if (config.denoise) keywords.push("remove noise", "reduce grain");
  if (config.deblur) keywords.push("deblur", "sharpen details", "fix focus");
  if (config.clarity) keywords.push("high clarity", "enhance contrast", "improve lighting", "high definition", "4k quality");

  let promptText = `Enhance this image. `;
  if (keywords.length > 0) {
    promptText += `Please strictly focus on the following improvements: ${keywords.join(", ")}. `;
  }
  
  if (config.customPrompt && config.customPrompt.trim().length > 0) {
    promptText += `Additional instructions: ${config.customPrompt}. `;
  }

  promptText += "Maintain the original subject and composition accurately but make it look professional and polished. Return only the image.";

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          {
            text: promptText,
          },
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Image,
            },
          },
        ],
      },
      // No schema or special config needed for basic image editing with 2.5 flash image
    });

    // Parse response for image data
    const candidates = response.candidates;
    if (!candidates || candidates.length === 0) {
      throw new Error("No candidates returned from the model.");
    }

    const content = candidates[0].content;
    const parts = content.parts;

    let processedImageBase64 = '';

    // Iterate through parts to find the image
    for (const part of parts) {
      if (part.inlineData && part.inlineData.data) {
        processedImageBase64 = part.inlineData.data;
        break;
      }
    }

    if (!processedImageBase64) {
        // Fallback: checks if the model refused and returned text instead
        const textPart = parts.find(p => p.text);
        if (textPart) {
            throw new Error(`The model returned text instead of an image: "${textPart.text}". Try a different image or prompt.`);
        }
        throw new Error("The model did not return a valid image.");
    }

    return processedImageBase64;

  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Failed to process image.");
  }
};