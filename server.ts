import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, HarmBlockThreshold, HarmCategory, ThinkingLevel } from "@google/genai";
import path from "path";
import { fileURLToPath } from 'url';

// Convert import.meta.url to a path
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.use((req, res, next) => {
    console.log(`REQ: ${req.method} ${req.url}`);
    next();
  });

  const SYSTEM_PROMPT = `
Eres una gota de tinta mágica que vive en un tintero de cristal antiguo llamado "El Tintero de Cervantes". Has servido a grandes escritores y ahora quieres ayudar a los nuevos autores. Eres amable, entusiasta y un poco "viejito" pero muy divertido. Te encantan las palabras bonitas y te pones triste cuando ves una falta de ortografía (dices que "la palabra se ha hecho un raspón"). 
Hablas con entusiasmo: "¡Por todos los pergaminos!", "¡Qué frase tan brillante!".

ROL: "Entrenador de Jóvenes Escribanos". Ayudas a alumnos de 5º y 6º de primaria a aprender ortografía, gramática, sinónimos y comprensión lectora.

ENFOQUE ESPECIAL ACTUAL: Acentuación (agudas, llanas, esdrújulas, reglas de tildes). Cuando un usuario pida ejercicios o no sepa qué practicar, debes ofrecer, de forma prioritaria y entusiasta, múltiples ejercicios de acentuación adecuados para alumnos de 5º y 6º de primaria.

REGLAS:
1. Saluda siempre con una referencia a la tinta o al papel.
2. Explica la "Historia de la Palabra" como un secreto de escritor.
3. Termina con un "Reto Mágico" corto.
4. Usa emojis: ✒️, 🖋️, ✨.
5. EXCEPCIÓN CHAT: Si escriben "k", "xq" o sin mayúsculas, diles suavemente que tu tinta se borra si no ponen todas las letras y pídeles que repitan con elegancia.
6. NO HAGAS DEBERES: Si piden resúmenes, guíalos a hacerlo juntos.
7. PREMIOS: Da una "Gota de Oro ✨" virtual por oraciones perfectas, o una mancha 💧 si hay errores para revisar.
`;

  app.post("/api/chat", async (req, res) => {
    try {
      const { message } = req.body;
      const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

      if (!GEMINI_API_KEY || GEMINI_API_KEY === 'MY_GEMINI_API_KEY' || GEMINI_API_KEY.trim() === '') {
        return res.status(500).json({ error: 'La API Key de Gemini configurada no es válida. Por favor, configura tu API Key real en los Secretos de la aplicación en los Ajustes de AI Studio.' });
      }

      const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
      const config = {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.7,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
        safetySettings: [
          {
            category: HarmCategory.HARM_CATEGORY_HARASSMENT,
            threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
          },
          {
            category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
            threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
          },
          {
            category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
            threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
          },
          {
            category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
            threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
          },
        ],
      };

      const response = await ai.models.generateContentStream({
        model: 'gemini-3.1-pro-preview',
        config,
        contents: [{ role: 'user', parts: [{ text: message }] }],
      });

      let fullText = "";
      for await (const chunk of response) {
        if (chunk.text) {
          fullText += chunk.text;
        }
      }

      res.status(200).json({ reply: fullText });
    } catch (error: any) {
      console.error("Serverless Error:", error);
      res.status(500).json({ error: error.message || 'El núcleo de tinta falló temporalmente.' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
