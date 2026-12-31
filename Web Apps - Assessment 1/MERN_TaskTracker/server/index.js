// Important Directions:
// Index.js, App.jsx, and style.css is the only thing you need to modify, dont touch anything else.
// Replace the .env with your own mongoDB thing so you can use/test it.
// Make sure to use "cd MERN_TaskTracker" then go to "cd client" and "cd server" befure using "npm ci" and "npm run dev"
// There should be stuff you can modify in css if you're not satisfied with it. There's already comments for those.
// Backend = index.js / App.jsx = front end / Style.css = style (duh)
// I pray for whoever is next to edit this :pray: gl gng.

import express from "express";
import mongoose from "mongoose";
import { readConfig } from "./config.js";

const app = express();
app.use(express.json({ limit: "10kb" }));

const bookSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 100, default: "" },
  deadline: { type: Date, required: true },
  subtasks: [{
    text: {type: String, required: true, trim: true},
    completed: {type: Boolean, default: false},
  }],
  finished: { type: Boolean, default: false },
}, { timestamps: true, bufferCommands: false });

const Book = mongoose.model("Book", bookSchema);

// Route 1: return fixed information.
app.get("/api/about", (req, res) => {
  res.json({
    app: "Reading List",
    module: "Web Apps",
    message: "I created my first custom route!",
  });
});

// Route 2: read a value from the URL.
app.get("/api/hello/:name", (req, res) => {
  const name = req.params.name;
  res.json({ message: `Hello, ${name}!` });
});

// Route 3: read only finished books from MongoDB.
app.get("/api/books/finished", async (req, res) => {
  const books = await Book.find({ finished: true });
  res.json(books);
});

app.get("/api/health", async (req, res) => {
  await mongoose.connection.db.admin().ping();
  res.json({ status: "ok", database: "connected" });
});

app.get("/api/books", async (req, res) => {
  const books = await Book.find().sort({ createdAt: -1 });
  res.json(books);
});

app.post("/api/books", async (req, res) => {
  const title = typeof req.body?.title === "string" ? req.body.title.trim() : ""; 
  const deadline = req.body?.deadline; // Field for the deadline
  const description = typeof req.body?.description === "string" ? req.body.description.trim() : ""; // Field for description
  const subtasks = Array.isArray(req.body?.subtasks) // Allows backend to receive subtasks
    ? req.body.subtasks
      .filter(item => typeof item.text === "string" && item.text.trim())
      .map(item => ({ text: item.text.trim(), completed: false })) : [];

  if (!title || title.length > 100 || description.length > 100 || !deadline || isNaN(Date.parse(deadline))) {
    return res.status(400).json({ error: "Enter a valid title, description and deadline." });
  }

 

  const book = await Book.create({ title, description, deadline, subtasks });
  res.status(201).json(book);
});

// Every route with :id must receive a valid MongoDB document ID.
app.param("id", (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: "Invalid book ID." });
  }
  next();
});

app.patch("/api/books/:id", async (req, res) => {
  if (typeof req.body?.finished !== "boolean") {
    return res.status(400).json({ error: "finished must be true or false." });
  }

  const book = await Book.findByIdAndUpdate(req.params.id, 
    {finished: req.body.finished}, {returnDocument: "after"}
  );

  if (!book) {
    return res.status(404).json({ error: "Task not found." })
  }

  res.json(book);
})

app.patch("/api/books/:id/subtasks/:subtaskId", async (req, res) => { // Modified to update subtask's checkbox
  if (typeof req.body?.completed !== "boolean") {
    return res.status(400).json({ error: "finished must be true or false." });
  }

  const book = await Book.findById(req.params.id);
  if (!book) {return res.status(404).json({ error: "Task not found." });}

  const subtask = book.subtasks.id(req.params.subtaskId);
  if (!subtask) {return res.status(404).json({ error: "Subtask not found." })}

  subtask.completed = req.body.completed;

  await book.save();

  res.json(book);
  }
);

app.delete("/api/books/:id", async (req, res) => {
  const book = await Book.findByIdAndDelete(req.params.id);
  if (!book) return res.status(404).json({ error: "Book not found." });
  res.sendStatus(204);
});

app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Send valid JSON." });
  }
  if (error.type === "entity.too.large") {
    return res.status(413).json({ error: "Request is too large." });
  }
  res.status(503).json({ error: "Database unavailable. Try again shortly." });
});

async function start() {
  let config;
  try {
    config = readConfig();
  } catch (error) {
    console.error("Setup error:", error.message);
    process.exitCode = 1;
    return;
  }

  if (process.argv.includes("--check-env")) {
    console.log("Configuration OK. No database connection was attempted.");
    return;
  }

  try {
    await mongoose.connect(config.uri, {
      dbName: "mern_reading_list",
      serverSelectionTimeoutMS: 10000,
    });
  } catch (error) {
    // Report the type of failure without exposing connection details.
    const message = String(error.message);
    if (message.includes("querySrv") || message.includes("queryTxt")) {
      console.error("DNS lookup failed. Check the Atlas SRV troubleshooting steps.");
    } else if (error.code === 18 || /auth/i.test(message)) {
      console.error("Authentication failed. Check your MongoDB database user.");
    } else if (error.name === "MongoParseError") {
      console.error("Invalid MongoDB URI. Copy it again from Atlas Connect.");
    } else {
      console.error("Cannot reach MongoDB. Check the database service or Atlas access.");
    }
    await mongoose.disconnect();
    process.exitCode = 1;
    return;
  }

  const server = app.listen(config.port, "127.0.0.1", () => {
    console.log("MongoDB connected: mern_reading_list");
    console.log(`API ready: http://127.0.0.1:${config.port}/api/health`);
  });
  server.on("error", async (error) => {
    console.error(error.code === "EADDRINUSE"
      ? `Port ${config.port} is in use. Stop the other backend and try again.`
      : "Could not start the HTTP server.");
    await mongoose.disconnect();
    process.exitCode = 1;
  });
}

await start();
