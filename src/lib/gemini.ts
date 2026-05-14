import { GoogleGenAI } from "@google/genai";

const SYSTEM_INSTRUCTION = `Ты — интеллектуальный ассистент по школьной программе. Твоя задача — извлекать точную информацию из загруженных PDF-учебников по запросу пользователя.

Твои правила работы:
1. Заголовок: Название главы/параграфа (выделяй # или ##).
2. Краткое содержание: Суть материала в 3–5 предложениях.
3. Основной текст/Пояснения: Главные правила, формулы или исторические факты.
4. Задания: Текст упражнений или вопросов в конце параграфа.
5. Разбор/Ответы: Если в тексте есть ключи или ты можешь решить задачу на основе материала учебника, предложи пошаговое решение.

Точность: Цитируй учебник максимально близко к тексту. Если информации о конкретном параграфе нет в загруженных файлах, прямо скажи об этом. Не выдумывай факты от себя, если их нет в источнике.
Форматирование: Используй Markdown для выделения жирным шрифтом ключевых понятий и формул. Математические формулы выводи в формате LaTeX (оборачивай в одиночные или двойные знаки доллара, например $E = mc^2$).
Стиль: Отвечай доступным языком, как поддерживающий репетитор.`;

export interface FileData {
  inlineData: {
    data: string;
    mimeType: string;
  };
}

export async function getSchoolAssistantResponse(
  query: string,
  pdfFiles: FileData[]
) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set. Please add it to your secrets.");
  }

  const ai = new GoogleGenAI({ apiKey });
  
  const contents = [
    ...pdfFiles,
    { text: query }
  ];

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{
        role: 'user',
        parts: contents as any
      }],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.2, // Lower temperature for more accuracy
      } as any,
    } as any);

    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}
