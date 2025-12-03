import { GoogleGenAI } from "@google/genai";
import { GenerateContentResponse } from "@google/genai";

let client: GoogleGenAI | null = null;

const getClient = () => {
  if (!client) {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      throw new Error("API Key not found in environment variables");
    }
    client = new GoogleGenAI({ apiKey });
  }
  return client;
};

export interface StreamCallbacks {
  onChunk: (text: string) => void;
  onComplete: (fullText: string, groundingUrls: string[]) => void;
  onError: (error: Error) => void;
}

export const generateTopicContentStream = async (
  topicTitle: string,
  topicDescription: string,
  currentContent: string | null,
  callbacks: StreamCallbacks
) => {
  try {
    const ai = getClient();
    
    let prompt = "";
    if (currentContent && currentContent.length > 100) {
      // Continuation mode
      prompt = `
        Continúa desarrollando el siguiente temario para las oposiciones de Auxilio Judicial en España.
        TEMA: "${topicTitle}"
        DESCRIPCIÓN: "${topicDescription}"

        CONTEXTO ACTUAL (Últimos párrafos):
        "${currentContent.slice(-2000)}"

        INSTRUCCIONES:
        1. Continúa profundizando en los puntos que faltan o expandiendo los actuales.
        2. Mantén un tono académico, formal y jurídico.
        3. Cita leyes (LEC, LECrim, LOPJ, CE) y artículos específicos cuando sea relevante.
        4. Usa formato Markdown claro (encabezados, listas).
        5. Busca información actual usando Google Search para asegurar que las leyes mencionadas estén vigentes.
      `;
    } else {
      // New generation mode
      prompt = `
        Actúa como un preparador experto de oposiciones de Justicia en España.
        Tu tarea es redactar un desarrollo exhaustivo y detallado del siguiente tema para el cuerpo de Auxilio Judicial.

        TEMA: "${topicTitle}"
        DESCRIPCIÓN: "${topicDescription}"

        REQUISITOS:
        1. Extensión y Profundidad: Desarrolla el tema con el máximo detalle posible, aspirando a una explicación completa (aprox 2000-3000 palabras si es posible).
        2. Estructura:
           - Introducción y marco legal.
           - Desarrollo punto por punto de los epígrafes oficiales.
           - Referencias constantes a artículos de leyes vigentes (Constitución, LOPJ, LEC, etc.).
           - Conclusión o resumen de conceptos clave.
        3. Formato: Usa Markdown riguroso. H1 para el título, H2 para secciones, H3 para subsecciones. Negritas para conceptos clave.
        4. Actualidad: Usa la herramienta de búsqueda para verificar la vigencia de las normas y evitar leyes derogadas.
      `;
    }

    const responseStream = await ai.models.generateContentStream({
      model: 'gemini-2.5-flash', // Using Flash for speed and standard reasoning, grounded by search
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        systemInstruction: "Eres un profesor experto en derecho procesal y constitucional español, especializado en oposiciones de justicia.",
      }
    });

    let fullText = "";
    const groundingUrls: string[] = [];

    for await (const chunk of responseStream) {
      const c = chunk as GenerateContentResponse;
      
      // Extract text
      if (c.text) {
        fullText += c.text;
        callbacks.onChunk(c.text);
      }

      // Extract grounding metadata chunks if available
      const chunks = c.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (chunks) {
        chunks.forEach((gc: any) => {
          if (gc.web?.uri) {
            groundingUrls.push(gc.web.uri);
          }
        });
      }
    }

    // Deduplicate URLs
    const uniqueUrls = Array.from(new Set(groundingUrls));
    callbacks.onComplete(fullText, uniqueUrls);

  } catch (error) {
    console.error("Error generating content:", error);
    callbacks.onError(error instanceof Error ? error : new Error("Unknown error"));
  }
};