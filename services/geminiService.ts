import { GoogleGenAI, Modality, Type } from "@google/genai";

// Helper to ensure we have an API key for advanced features
export const ensureApiKey = async () => {
  if (window.aistudio && window.aistudio.hasSelectedApiKey) {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await window.aistudio.openSelectKey();
    }
  }
};

export const checkApiKeyStatus = async (): Promise<boolean> => {
  if (window.aistudio && window.aistudio.hasSelectedApiKey) {
    return await window.aistudio.hasSelectedApiKey();
  }
  return !!process.env.API_KEY; // Fallback to env var if aistudio object isn't present
};

export const promptApiKey = async () => {
  if (window.aistudio && window.aistudio.openSelectKey) {
    await window.aistudio.openSelectKey();
  }
};

const getAIClient = () => {
  // Always create a new instance to pick up potentially new keys selected by the user
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

// --- Text & Chat ---

export const generateLessonContent = async (level: string, topic: string) => {
  const ai = getAIClient();
  let systemInstruction = "";
  
  switch(level) {
    case 'BEGINNER':
      systemInstruction = "You are a friendly, energetic kindergarten teacher. Use simple words, emojis, and repetition. Explain basic English concepts used in US/UK primary schools.";
      break;
    case 'INTERMEDIATE':
      systemInstruction = "You are a cool high school student. Use current slang (lit, bet, cap), compare US vs UK teen culture, and explain high school topics. Be relatable.";
      break;
    case 'ADVANCED':
      systemInstruction = "You are a seasoned professional executive. Use business jargon, complex idioms, cultural nuances, and appropriate 'strong language' (swear words used in professional frustration/emphasis) common in US/UK workplaces. Focus on fluency and native-like expression.";
      break;
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Create a short, engaging lesson about "${topic}". Structure it with a Title, an Introduction, a Main Concept, and a cultural "Did you know?" fact.`,
    config: { systemInstruction }
  });
  
  return response.text;
};

export const chatWithTutor = async (history: {role: string, parts: {text: string}[]}[], message: string, level: string) => {
  const ai = getAIClient();
  let systemInstruction = "";
     switch(level) {
    case 'BEGINNER': systemInstruction = "Roleplay as a funny cartoon character teaching kids."; break;
    case 'INTERMEDIATE': systemInstruction = "Roleplay as a sarcastic but helpful American teenager."; break;
    case 'ADVANCED': systemInstruction = "Roleplay as a strict but brilliant British professor mixed with a Wall Street trader."; break;
  }

  const chat = ai.chats.create({
    model: 'gemini-3-pro-preview',
    config: { systemInstruction },
    history: history as any
  });

  const response = await chat.sendMessage({ message });
  return response.text;
};

// --- Quiz Generation ---

export const generateQuiz = async (topic: string, level: string) => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Generate 10 multiple choice questions about "${topic}" for ${level} level English students. Return JSON only.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswer: { type: Type.INTEGER, description: "Index of the correct answer (0-3)" }
          }
        }
      }
    }
  });
  return JSON.parse(response.text || "[]");
};

// --- Image Generation (Pro) ---

export const generateLessonImage = async (prompt: string, aspectRatio: string = "16:9") => {
  await ensureApiKey(); // Required for Pro Image
  const ai = getAIClient();
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio,
          imageSize: "1K"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image generated");
  } catch (e) {
    console.error("Image gen failed", e);
    return null;
  }
};

// --- Image Editing (Flash) ---

export const editImageParams = async (base64Image: string, prompt: string) => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { inlineData: { mimeType: 'image/png', data: base64Image.split(',')[1] } },
        { text: prompt }
      ]
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
};

// --- Video Generation (Veo) ---

export const generateVeoVideo = async (prompt: string) => {
  await ensureApiKey(); // Required for Veo
  const ai = getAIClient();

  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: prompt,
    config: {
      numberOfVideos: 1,
      resolution: '720p', // Fast preview supports 720p
      aspectRatio: '16:9'
    }
  });

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const uri = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!uri) return null;

  // Append key for download
  const videoUrl = `${uri}&key=${process.env.API_KEY}`;
  return videoUrl;
};

// --- TTS ---

export const speakText = async (text: string, voiceName: string = 'Kore') => {
  if (!text || !text.trim()) return null;
  
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  return base64Audio;
};

// --- Video Understanding ---
export const analyzeVideo = async (file: File, prompt: string) => {
    // Helper to convert file to base64
    const fileToGenerativePart = async (file: File): Promise<{inlineData: {data: string, mimeType: string}}> => {
        const base64EncodedDataPromise = new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
            reader.readAsDataURL(file);
        });
        return {
            inlineData: { data: await base64EncodedDataPromise as string, mimeType: file.type },
        };
    };

    const ai = getAIClient();
    const videoPart = await fileToGenerativePart(file);
    
    const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: {
            parts: [videoPart, { text: prompt }]
        }
    });

    return response.text;
}