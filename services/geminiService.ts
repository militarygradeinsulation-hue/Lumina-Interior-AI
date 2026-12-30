
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { ImageSize, AspectRatio, DetectedObject, LightingConfig, RoomType, ReferenceImage } from "../types";

const getAIClient = () => {
  if (!process.env.API_KEY) {
    throw new Error("Gemini API Key is not selected. Please select a key in the AI Studio Settings.");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const REFERENCE_LIBRARY: ReferenceImage[] = [
  {
    id: 'ref-kitchen',
    type: RoomType.KITCHEN,
    url: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1600&q=80',
    description: 'Modern minimalist kitchen with white cabinetry and a large marble island.'
  },
  {
    id: 'ref-bedroom',
    type: RoomType.BEDROOM,
    url: 'https://images.unsplash.com/photo-1505691938895-1758d7eaa511?auto=format&fit=crop&w=1600&q=80',
    description: 'Warm, cozy bedroom with natural wood textures and soft ambient lighting.'
  },
  {
    id: 'ref-living',
    type: RoomType.LIVING_ROOM,
    url: 'https://images.unsplash.com/photo-1583847268964-b28dc2f51f92?auto=format&fit=crop&w=1600&q=80',
    description: 'Contemporary living room with high ceilings, a leather sofa, and a large fireplace.'
  },
  {
    id: 'ref-outdoor',
    type: RoomType.OUTDOOR,
    url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1600&q=80',
    description: 'Luxury outdoor patio with an infinity pool and modern seating at sunset.'
  },
  {
    id: 'ref-office',
    type: RoomType.OFFICE,
    url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80',
    description: 'Sleek industrial office space with exposed brick and a spacious ergonomic desk.'
  }
];

/**
 * Resizes an image to a maximum dimension to optimize for API processing.
 */
async function optimizeImage(input: string, maxDim: number = 1024): Promise<{ data: string, mimeType: string }> {
  let source = input;
  
  // If it's a URL, we might need to fetch it to avoid CORS issues with canvas
  if (input.startsWith('http')) {
    const res = await fetch(input);
    const blob = await res.blob();
    source = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxDim) {
          height *= maxDim / width;
          width = maxDim;
        }
      } else {
        if (height > maxDim) {
          width *= maxDim / height;
          height = maxDim;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      resolve({
        data: dataUrl.split(',')[1],
        mimeType: 'image/jpeg'
      });
    };
    img.src = source;
  });
}

/**
 * Uses Gemini to find the best matching reference image based on user input.
 */
export async function findBestMatchingImage(query: string, roomType: RoomType): Promise<{ image: string, reason: string }> {
  const ai = getAIClient();
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Based on the user request "${query}" for a ${roomType}, which of these reference images is the best architectural fit?
    
    Options:
    ${REFERENCE_LIBRARY.map(ref => `- ID: ${ref.id}, Description: ${ref.description}`).join('\n')}
    
    Return the ID of the chosen image and a professional reason for the selection in JSON format.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          selectedId: { type: Type.STRING },
          reason: { type: Type.STRING }
        },
        required: ["selectedId", "reason"]
      }
    }
  });

  const { selectedId, reason } = JSON.parse(response.text);
  const selectedRef = REFERENCE_LIBRARY.find(r => r.id === selectedId) || REFERENCE_LIBRARY[0];
  
  return {
    image: selectedRef.url,
    reason: reason
  };
}

/**
 * Generates an entirely new interior space.
 * Uses gemini-3.1-flash-image-preview for general cases,
 * or gemini-3-pro-image-preview for studio-quality images.
 */
export async function generateInteriorFromText(
  prompt: string, 
  roomType: string,
  config: { size: ImageSize; ratio: AspectRatio; quality?: 'standard' | 'studio' }
): Promise<string> {
  const ai = getAIClient();
  const model = config.quality === 'studio' ? 'gemini-3-pro-image-preview' : 'gemini-3.1-flash-image-preview';
  
  const response = await ai.models.generateContent({
    model: model,
    contents: {
      parts: [
        {
          text: `A professional, high-end interior design photograph of a ${roomType}. 
          Style and details: ${prompt}. 
          Cinematic lighting, 8k resolution, architectural magazine quality.`,
        },
      ],
    },
    config: {
      imageConfig: {
        aspectRatio: config.ratio,
        imageSize: config.size
      }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Neural materialize failed.");
}

/**
 * Analyzes an image and detects specific objects with their coordinates.
 * Uses gemini-3.1-pro-preview as requested for high-quality image understanding.
 */
export async function analyzeImage(base64Image: string): Promise<{ text: string, objects: DetectedObject[] }> {
  const ai = getAIClient();
  
  // Optimize image for analysis
  const { data: imageData, mimeType } = await optimizeImage(base64Image);

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-pro-preview',
    contents: {
      parts: [
        {
          inlineData: {
            data: imageData,
            mimeType: mimeType,
          },
        },
        {
          text: `Analyze this interior design for a professional architect. 
          1. Provide a detailed text assessment of the style, layout, and lighting.
          2. Detect all major furniture items and architectural features. 
          For each detected item, return its name and normalized bounding box [ymin, xmin, ymax, xmax] where 0-1000 represents the image area.
          
          Return your response in JSON format.`,
        },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          assessment: { type: Type.STRING, description: "Professional assessment text." },
          detected_objects: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                box_2d: { 
                  type: Type.ARRAY, 
                  items: { type: Type.NUMBER },
                  description: "[ymin, xmin, ymax, xmax] coordinates from 0-1000"
                }
              },
              required: ["name", "box_2d"]
            }
          }
        },
        required: ["assessment", "detected_objects"]
      }
    }
  });

  const data = JSON.parse(response.text);
  return {
    text: data.assessment,
    objects: data.detected_objects
  };
}

/**
 * Performs complex architectural analysis using Thinking Mode (HIGH).
 */
export async function performDeepAnalysis(base64Image: string, query: string): Promise<string> {
  const ai = getAIClient();
  const { data: imageData, mimeType } = await optimizeImage(base64Image);

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-pro-preview',
    contents: {
      parts: [
        { inlineData: { data: imageData, mimeType } },
        { text: `As a senior architectural critic, perform a deep analysis based on this query: ${query}. 
        Consider structural integrity, material science, historical context, and ergonomic flow. 
        Be extremely detailed and thorough.` }
      ]
    },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
      // Note: maxOutputTokens is intentionally omitted per requirements
    }
  });

  return response.text;
}

/**
 * Researches design trends or products using Google Search grounding.
 */
export async function researchDesignContext(query: string): Promise<string> {
  const ai = getAIClient();
  
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash',
    contents: `Research the following design topic and provide up-to-date information, trends, and specific product recommendations: ${query}`,
    config: {
      tools: [{ googleSearch: {} }]
    }
  });

  return response.text;
}

/**
 * Edits an existing image using Gemini 3.1 Flash Image.
 */
export async function editInteriorImage(
  base64Image: string,
  prompt: string,
  roomType: string,
  selectedColor?: string,
  lighting?: LightingConfig
): Promise<string> {
  const ai = getAIClient();
  
  // Optimize image for editing
  const { data: imageData, mimeType } = await optimizeImage(base64Image, 1536);

  const isSimpleEdit = /^(replace|add|remove|change|make|delete)\b/i.test(prompt.trim());
  
  let finalPrompt = `[Room: ${roomType}] ${prompt}.`;
  
  if (!isSimpleEdit) {
    const colorContext = selectedColor ? `Use ${selectedColor} as an accent color.` : "";
    const lightingContext = lighting ? `Lighting: ${lighting.direction}, intensity ${lighting.intensity}%, color ${lighting.color}.` : "";
    finalPrompt += ` ${colorContext} ${lightingContext} Preserve the structural layout but modernize the aesthetics.`;
  } else {
    finalPrompt += ` Please only edit the specific object mentioned and leave the rest of the image exactly as it is.`;
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-flash-image-preview',
    contents: {
      parts: [
        {
          inlineData: {
            data: imageData,
            mimeType: mimeType,
          },
        },
        {
          text: finalPrompt,
        },
      ],
    },
    config: {
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
    }
  }

  throw new Error("The synthesis failed.");
}
