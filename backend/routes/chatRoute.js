// backend/routes/chatRoute.js
import express from "express";
import Chat from "../models/Chat.js";
import OpenAI from "openai";
import multer from "multer";
import axios from "axios";
import { load } from "cheerio";   // ✅ correct way for cheerio
import pdfParse from "pdf-parse-fixed";  // ✅ fixed pdf parser
import mammoth from "mammoth";

const router = express.Router();
const upload = multer(); // memory storage

// ✅ OpenAI client
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// ========== Helper: Ask OpenAI ==========
async function askAI(prompt) {
  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: "You are a helpful assistant." },
      { role: "user", content: prompt },
    ],
  });
  return response.choices?.[0]?.message?.content ?? "";
}

// ========== 1. Normal Ask ==========
router.post("/ask", async (req, res) => {
  try {
    const { userId, message } = req.body;
    if (!userId || !message) {
      return res.status(400).json({ success: false, message: "User ID and message required" });
    }

    const aiReply = await askAI(message);

    const updatedChat = await Chat.findOneAndUpdate(
      { user: userId },
      {
        $push: {
          messages: [
            { sender: "user", content: message, timestamp: new Date() },
            { sender: "bot", content: aiReply, timestamp: new Date() },
          ],
        },
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, reply: aiReply, chat: updatedChat.messages });
  } catch (error) {
    console.error("❌ /ask error:", error);
    res.status(500).json({ success: false, message: "AI request failed" });
  }
});

// ========== 2. Ask From File ==========
router.post("/ask-from-file", upload.single("file"), async (req, res) => {
  try {
    const { userId, question } = req.body;
    if (!req.file || !question) {
      return res.status(400).json({ success: false, message: "File and question required" });
    }

    let text = "";
    if (req.file.mimetype === "application/pdf") {
      const pdfData = await pdfParse(req.file.buffer);
      text = pdfData.text;
    } else if (req.file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      const result = await mammoth.extractRawText({ buffer: req.file.buffer });
      text = result.value;
    } else {
      text = req.file.buffer.toString("utf-8"); // fallback for txt
    }

    const prompt = `Answer the question based on this document:\n\n${text}\n\nQuestion: ${question}`;
    const aiReply = await askAI(prompt);

    res.json({ success: true, reply: aiReply });
  } catch (error) {
    console.error("❌ /ask-from-file error:", error);
    res.status(500).json({ success: false, message: "File Q&A failed" });
  }
});

// ========== 3. Crawl Website & Ask ==========
router.post("/crawl-and-ask", async (req, res) => {
  try {
    const { url, question } = req.body;
    if (!url || !question) {
      return res.status(400).json({ success: false, message: "URL and question required" });
    }

    const { data } = await axios.get(url);
    const $ = load(data); // ✅ use load()
    const pageText = $("body").text().replace(/\s+/g, " ").trim().slice(0, 5000);

    const prompt = `Answer the question based on this web page:\n\n${pageText}\n\nQuestion: ${question}`;
    const aiReply = await askAI(prompt);

    res.json({ success: true, reply: aiReply });
  } catch (error) {
    console.error("❌ /crawl-and-ask error:", error);
    res.status(500).json({ success: false, message: "Web crawl Q&A failed" });
  }
});

// ========== 4. Save Chat ==========
router.post("/save", async (req, res) => {
  try {
    const { userId, messages } = req.body;
    if (!userId || !Array.isArray(messages)) {
      return res.status(400).json({ success: false, message: "Invalid data" });
    }

    await Chat.findOneAndUpdate(
      { user: userId },
      { $push: { messages: { $each: messages } } },
      { upsert: true, new: true }
    );

    res.status(201).json({ success: true, message: "Chat saved successfully" });
  } catch (error) {
    console.error("❌ Error saving chat:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ========== 5. Fetch Chat History ==========
router.get("/history", async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) {
      return res.status(400).json({ success: false, message: "User ID is required" });
    }

    const chat = await Chat.findOne({ user: userId });
    res.status(200).json({ success: true, chats: chat?.messages || [] });
  } catch (error) {
    console.error("❌ Error fetching chat history:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

export default router;
