import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { Telegraf, Markup } from "telegraf";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import multer from "multer";
import * as admin from "firebase-admin";

import fs from "fs";

dotenv.config();

// Ensure uploads directory exists
const UPLOADS_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR);
}

// We use the firestoreDatabaseId from the config if available
import firebaseConfig from "./firebase-applet-config.json" assert { type: "json" };

console.log("Initializing server...");

if (!admin.apps.length) {
  try {
    admin.initializeApp({
      projectId: firebaseConfig.projectId,
    });
    console.log("Firebase Admin initialized");
  } catch (err) {
    console.error("Firebase Admin init failed:", err);
  }
}

const db = admin.firestore();
try {
  if (firebaseConfig.firestoreDatabaseId) {
    // @ts-ignore
    db.settings({ databaseId: firebaseConfig.firestoreDatabaseId });
    console.log(`Using database: ${firebaseConfig.firestoreDatabaseId}`);
  }
} catch (err) {
  console.warn("Could not set databaseId, defaulting to default:", err);
}

const app = express();
const PORT = 3000;
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const APP_URL = process.env.APP_URL;

app.use(express.json());

// --- Health Check ---
app.get("/api/health", (req, res) => res.json({ status: "ok", botActive: !!TOKEN }));

// --- Database (Firestore) ---
const TEXTBOOKS_COLLECTION = "textbooks";

interface Textbook {
  id: string;
  grade: string;
  subject: string;
  fileName: string;
  base64Data: string;
}

// --- Gemini Configuration ---
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const SYSTEM_INSTRUCTION = `Ти — інтелектуальний асистент зі шкільної програми. Твоє завдання — витягувати точну інформацію із завантажених PDF-підручників за запитом користувача.

Твої правила роботи:
1. Заголовок: Назва глави/параграфа.
2. Короткий зміст: Суть матеріалу в 3–5 реченнях.
3. Основний текст/Пояснення: Головні правила, формули або історичні факти.
4. Завдання: Текст вправ або запитань у кінці параграфа.
5. Розбір/Відповіді: Покрокове рішення на основе підручника.

Точність: Цитуй підручник максимально близько до тексту.
Форматування: Використовуй Markdown. Математичні формули в LaTeX (наприклад, $E = mc^2$). Мова відповіді — виключно українська.`;

// --- Admin API ---
const upload = multer({ limits: { fileSize: 20 * 1024 * 1024 } }); // 20MB limit

app.post("/api/admin/upload", upload.single("file"), async (req, res) => {
  const { grade, subject } = req.body;
  const file = req.file;

  if (!file || !grade || !subject) {
    return res.status(400).json({ error: "Missing data" });
  }

  const id = `${grade}-${subject}-${Date.now()}`;
  const filePath = path.join(UPLOADS_DIR, `${id}.pdf`);
  
  try {
    fs.writeFileSync(filePath, file.buffer);
    
    const textbookData = {
      id,
      grade,
      subject,
      fileName: file.originalname,
      filePath: `${id}.pdf`,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    await db.collection(TEXTBOOKS_COLLECTION).doc(id).set(textbookData);
    console.log(`Admin uploaded: ${subject} for ${grade} grade (saved to disk)`);
    res.json({ success: true, id });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ error: "Failed to save textbook" });
  }
});

app.get("/api/admin/textbooks", async (req, res) => {
  try {
    const snapshot = await db.collection(TEXTBOOKS_COLLECTION).orderBy("createdAt", "desc").get();
    const list = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: data.id,
        grade: data.grade,
        subject: data.subject,
        fileName: data.fileName,
      };
    });
    res.json(list);
  } catch (error) {
    console.error("Fetch error:", error);
    res.status(500).json({ error: "Failed to fetch textbooks" });
  }
});

// --- Telegram Bot (User Interface) ---
if (TOKEN) {
  const bot = new Telegraf(TOKEN);
  console.log("Telegram Bot initialization...");

  bot.use(async (ctx, next) => {
    console.log(`Bot update received: ${ctx.updateType} from ${ctx.from?.id}`);
    try {
      await next();
    } catch (err) {
      console.error("Bot middleware error:", err);
    }
  });
  const userState: Record<number, { step: string; grade?: string; subject?: string }> = {};

  bot.start((ctx) => {
    ctx.reply(
      "Привіт, учню! 👋 Я твій розумний помічник.\nОбери свій клас:",
      Markup.inlineKeyboard([
        [Markup.button.callback("5 клас", "grade_5"), Markup.button.callback("6 клас", "grade_6")],
        [Markup.button.callback("7 клас", "grade_7"), Markup.button.callback("8 клас", "grade_8")],
        [Markup.button.callback("9 клас", "grade_9"), Markup.button.callback("10 клас", "grade_10")],
        [Markup.button.callback("11 клас", "grade_11")]
      ])
    );
  });

  // Хендлер вибору класу
  bot.action(/^grade_(\d+)$/, async (ctx) => {
    const grade = ctx.match[1];
    userState[ctx.from.id] = { step: "choice_subject", grade };

    try {
      const snapshot = await db.collection(TEXTBOOKS_COLLECTION).where("grade", "==", grade).get();
      const availableSubjects = [...new Set(snapshot.docs.map(doc => doc.data().subject))];
      
      if (availableSubjects.length === 0) {
        return ctx.reply(`На жаль, для ${grade} класу ще не завантажено жодного підручника. Попроси вчителя додати їх в адмінці!`);
      }

      const buttons = availableSubjects.map(s => [Markup.button.callback(s, `sub_${s}`)]);
      ctx.reply("Чудово! Тепер обери потрібний предмет:", Markup.inlineKeyboard(buttons));
    } catch (error) {
      console.error(error);
      ctx.reply("Вибачте, сталася помилка при отриманні списку предметів.");
    }
  });

  // Хендлер вибору предмета
  bot.action(/^sub_(.+)$/, (ctx) => {
    const subject = ctx.match[1];
    const state = userState[ctx.from.id];
    if (state) {
      state.subject = subject;
      state.step = "awaiting_topic";
    }
    ctx.reply(`Прийнято: ${state?.grade} клас, ${subject}. 📚\n\nНапиши номер параграфа, сторінку або назву теми, яку потрібно розібрати.`);
  });

  // Хендлер текстових запитів (тема/параграф)
  bot.on("text", async (ctx) => {
    const state = userState[ctx.from.id];
    if (!state || state.step !== "awaiting_topic") {
      return ctx.reply("Будь ласка, почни з команди /start та обери клас/предмет.");
    }

    try {
      const snapshot = await db.collection(TEXTBOOKS_COLLECTION)
        .where("grade", "==", state.grade)
        .where("subject", "==", state.subject)
        .limit(1)
        .get();

      if (snapshot.empty) {
        return ctx.reply("Помилка: підручник більше не доступний. Спробуй оновити вибір через /start.");
      }

      const textbookData = snapshot.docs[0].data();
      const filePath = path.join(UPLOADS_DIR, textbookData.filePath);
      
      if (!fs.existsSync(filePath)) {
        return ctx.reply("Помилка: файл підручника не знайдено на сервері.");
      }

      const fileBuffer = fs.readFileSync(filePath);
      const base64Data = fileBuffer.toString("base64");

      ctx.reply("Шукаю в підручнику та готую розбір... 🔍 Це займе кілька секунд.");

      const prompt = `Клас: ${state.grade}, Предмет: ${state.subject}, Тема: ${ctx.message.text}`;
      
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: {
          parts: [
            { inlineData: { data: base64Data, mimeType: "application/pdf" } },
            { text: prompt }
          ]
        },
        config: { systemInstruction: SYSTEM_INSTRUCTION }
      });

      const responseText = response.text;
      
      if (!responseText) {
        throw new Error("Empty response from AI");
      }
      
      if (responseText.length > 4000) {
        await ctx.reply(responseText.substring(0, 4000), { parse_mode: "Markdown" });
        await ctx.reply(responseText.substring(4000), { parse_mode: "Markdown" });
      } else {
        await ctx.reply(responseText, { parse_mode: "Markdown" });
      }
      
      ctx.reply("Можу допомогти з чимось ще з цього предмета? Просто напиши нову тему.");
    } catch (error) {
      console.error(error);
      ctx.reply("Сталася помилка при зверненні до ШІ. Можливо, файл занадто великий або сервіс тимчасово недоступний.");
    }
  });

  const webhookPath = `/api/bot/${TOKEN}`;
  if (APP_URL && APP_URL.startsWith("https")) {
    app.use(bot.webhookCallback(webhookPath));
    bot.telegram.setWebhook(`${APP_URL}${webhookPath}`)
      .then(() => console.log(`Webhook set: ${APP_URL}${webhookPath}`))
      .catch(err => console.error("Webhook error:", err));
  } else {
    console.log("APP_URL not set or not HTTPS, starting bot via polling...");
    bot.launch()
      .then(() => console.log("Bot started polling"))
      .catch(err => console.error("Bot polling error:", err));
  }
}

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => res.sendFile(path.join(distPath, "index.html")));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Шкільний Помічник запущений на порту ${PORT}`);
  });
}

startServer();

