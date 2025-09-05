// // backend/routes/docaiRoutes.js
// import express from "express";
// import OpenAI from "openai";
// import multer from "multer";
// import axios from "axios";
// import cheerio from "cheerio";

// const router = express.Router();
// const upload = multer();
// const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// async function askModel(messages, model = "gpt-4o-mini") {
//   const resp = await client.chat.completions.create({
//     model,
//     messages,
//   });
//   return resp.choices?.[0]?.message?.content ?? "";
// }

// // 🔹 Stored documents
// router.post("/ask", async (req, res) => {
//   try {
//     const { companyName, question } = req.body;
//     if (!question) return res.status(400).json({ success: false, message: "Question required" });

//     const storedContext = `Stored docs for ${companyName}: ...`; // TODO: load from DB

//     const messages = [
//       { role: "system", content: "You are a helpful assistant." },
//       { role: "user", content: `${storedContext}\n\nQuestion: ${question}` },
//     ];

//     const answer = await askModel(messages);
//     res.json({ success: true, data: answer });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// });

// // 🔹 Uploaded file
// router.post("/ask-from-file", upload.single("file"), async (req, res) => {
//   try {
//     if (!req.file) return res.status(400).json({ success: false, message: "File required" });
//     const question = req.body.question;

//     const text = req.file.buffer.toString("utf8").slice(0, 20000); // simple text extract

//     const messages = [
//       { role: "system", content: "You are a helpful assistant." },
//       { role: "user", content: `Document:\n${text}\n\nQuestion: ${question}` },
//     ];

//     const answer = await askModel(messages);
//     res.json({ success: true, data: answer });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// });

// // 🔹 Crawl website
// router.post("/crawl-and-ask", async (req, res) => {
//   try {
//     const { url, question } = req.body;
//     if (!url) return res.status(400).json({ success: false, message: "URL required" });

//     const page = await axios.get(url, { timeout: 10000 });
//     const $ = cheerio.load(page.data);
//     const text = $("body").text().replace(/\s+/g, " ").slice(0, 30000);

//     const messages = [
//       { role: "system", content: "You are a helpful assistant." },
//       { role: "user", content: `Webpage:\n${text}\n\nQuestion: ${question}` },
//     ];

//     const answer = await askModel(messages);
//     res.json({ success: true, data: answer });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// });

// export default router;
