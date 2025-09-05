import dotenv from "dotenv";
import express from "express";
import { connect } from "mongoose";
import cors from "cors";

import authRoutes from "./routes/auth.js";
import chatRoutes from "./routes/chatRoute.js";

dotenv.config();
const app = express();

// middleware
app.use(cors());
app.use(express.json());

// sanity checks
if (!process.env.MONGO_URI) {
  console.error("❌ MONGO_URI is not defined in .env");
  process.exit(1);
}
if (!process.env.JWT_SECRET) {
  console.error("❌ JWT_SECRET is not defined in .env");
  process.exit(1);
}

// connect to MongoDB (clean, no deprecated flags)
connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => {
    console.error("❌ MongoDB error:", err);
    process.exit(1);
  });

// routes
app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);

// health check
app.get("/health", (req, res) => res.json({ ok: true }));

// start server
const PORT = process.env.PORT || 8000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));