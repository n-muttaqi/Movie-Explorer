import cors from "cors";
import dotenv from "dotenv";
import express, { Request, Response } from "express";
import { connectDB } from "./config/db";
import movieRoutes from "./routes/movies";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI = process.env.MONGODB_URI || "";

app.use(cors());
app.use(express.json());

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({ status: "ok", milestone: 1 });
});

app.use("/api/movies", movieRoutes);

const startServer = async (): Promise<void> => {
  if (!MONGODB_URI) {
    console.error("Missing MONGODB_URI in environment variables");
    process.exit(1);
  }

  await connectDB(MONGODB_URI);

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

startServer();