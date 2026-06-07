import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";

const JWT_SECRET = process.env.JWT_SECRET || "vaultdesk_secure_salt_912384723984";
const DB_PATH = path.join(process.cwd(), "data", "vaultdesk_db.json");

// Define basic structural schema for JSON database
interface DBStructure {
  users: any[];
  workspaces: any[];
  topics: any[];
}

// Ensure the local database file exists
function ensureDB() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(
      DB_PATH,
      JSON.stringify({ users: [], workspaces: [], topics: [] }, null, 2)
    );
  }
}

// Read database
function readDB(): DBStructure {
  ensureDB();
  try {
    const content = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(content);
  } catch (error) {
    console.error("Failed to read database, falling back to empty structure", error);
    return { users: [], workspaces: [], topics: [] };
  }
}

// Atomic database write
function writeDB(data: DBStructure) {
  ensureDB();
  const tempPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2));
  fs.renameSync(tempPath, DB_PATH);
}

// JWT Token generation using built-in crypto
function generateToken(payload: object): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`${header}.${body}`)
    .digest("base64url");
  return `${header}.${body}.${signature}`;
}

// JWT Token verify using built-in crypto
function verifyToken(token: string): any | null {
  try {
    const [header, body, signature] = token.split(".");
    if (!header || !body || !signature) return null;
    const expectedSignature = crypto
      .createHmac("sha256", JWT_SECRET)
      .update(`${header}.${body}`)
      .digest("base64url");
    if (signature !== expectedSignature) return null;
    return JSON.parse(Buffer.from(body, "base64url").toString("utf-8"));
  } catch (err) {
    return null;
  }
}

// Password hashing function (scrypt with random salt)
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return `${salt}:${hash}`;
}

// Password verification function
function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, originalHash] = storedHash.split(":");
  if (!salt || !originalHash) return false;
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return hash === originalHash;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Add standard body parsers
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // --- API Authentication Middleware ---
  function authenticate(req: any, res: any, next: any) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Access denied. Token is missing or invalid." });
    }
    const token = authHeader.split(" ")[1];
    const payload = verifyToken(token);
    if (!payload || !payload.id) {
      return res.status(401).json({ error: "Access token is invalid or expired." });
    }
    req.userId = payload.id;
    next();
  }

  // --- Authentication Routes ---
  app.post("/api/auth/register", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password || email.trim() === "" || password.trim() === "") {
      return res.status(400).json({ error: "Email and password are required fields." });
    }

    const trimmedEmail = email.toLowerCase().trim();
    const db = readDB();

    // Check if user already exists
    const userExists = db.users.some((u) => u.email === trimmedEmail);
    if (userExists) {
      return res.status(400).json({ error: "An account with this email already exists." });
    }

    const newUser = {
      id: crypto.randomUUID(),
      email: trimmedEmail,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    writeDB(db);

    const token = generateToken({ id: newUser.id, email: newUser.email });
    res.status(201).json({
      user: { id: newUser.id, email: newUser.email, createdAt: newUser.createdAt },
      token,
    });
  });

  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required fields." });
    }

    const trimmedEmail = email.toLowerCase().trim();
    const db = readDB();

    const user = db.users.find((u) => u.email === trimmedEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = generateToken({ id: user.id, email: user.email });
    res.json({
      user: { id: user.id, email: user.email, createdAt: user.createdAt },
      token,
    });
  });

  app.get("/api/auth/me", authenticate, (req: any, res) => {
    const db = readDB();
    const user = db.users.find((u) => u.id === req.userId);
    if (!user) {
      return res.status(404).json({ error: "User profile not found." });
    }
    res.json({ id: user.id, email: user.email, createdAt: user.createdAt });
  });

  // --- Workspaces CRUD ---
  app.get("/api/workspaces", authenticate, (req: any, res) => {
    const db = readDB();
    const userWorkspaces = db.workspaces.filter((w) => w.userId === req.userId);
    res.json(userWorkspaces);
  });

  app.post("/api/workspaces", authenticate, (req: any, res) => {
    const { name, color, icon } = req.body;
    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "Workspace name is required." });
    }

    const db = readDB();
    const newWorkspace = {
      id: crypto.randomUUID(),
      userId: req.userId,
      name: name.trim(),
      color: color || "indigo",
      icon: icon || "Folder",
      createdAt: new Date().toISOString(),
    };

    db.workspaces.push(newWorkspace);
    writeDB(db);
    res.status(201).json(newWorkspace);
  });

  app.put("/api/workspaces/:id", authenticate, (req: any, res) => {
    const { id } = req.params;
    const { name, color, icon } = req.body;
    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "Workspace name is required." });
    }

    const db = readDB();
    const workspaceIdx = db.workspaces.findIndex((w) => w.id === id && w.userId === req.userId);
    if (workspaceIdx === -1) {
      return res.status(404).json({ error: "Workspace not found." });
    }

    db.workspaces[workspaceIdx] = {
      ...db.workspaces[workspaceIdx],
      name: name.trim(),
      color: color || db.workspaces[workspaceIdx].color,
      icon: icon || db.workspaces[workspaceIdx].icon,
    };

    writeDB(db);
    res.json(db.workspaces[workspaceIdx]);
  });

  app.delete("/api/workspaces/:id", authenticate, (req: any, res) => {
    const { id } = req.params;
    const db = readDB();

    const workspaceIdx = db.workspaces.findIndex((w) => w.id === id && w.userId === req.userId);
    if (workspaceIdx === -1) {
      return res.status(404).json({ error: "Workspace not found." });
    }

    // Delete workspace
    db.workspaces.splice(workspaceIdx, 1);

    // Also cascade delete all topics in this workspace for this user
    db.topics = db.topics.filter((t) => !(t.workspaceId === id && t.userId === req.userId));

    writeDB(db);
    res.json({ message: "Workspace and its topics deleted successfully." });
  });

  // --- Topics CRUD ---
  app.get("/api/topics", authenticate, (req: any, res) => {
    const db = readDB();
    const userTopics = db.topics.filter((t) => t.userId === req.userId);
    res.json(userTopics);
  });

  app.post("/api/topics", authenticate, (req: any, res) => {
    const { workspaceId, title, tags, revisionStatus, richNotes, codeSnippets } = req.body;
    if (!workspaceId) {
      return res.status(400).json({ error: "Workspace ID is required." });
    }
    if (!title || title.trim() === "") {
      return res.status(400).json({ error: "Topic title is required." });
    }

    const db = readDB();
    // Validate that the workspace exists and belongs to the user
    const workspaceExists = db.workspaces.some((w) => w.id === workspaceId && w.userId === req.userId);
    if (!workspaceExists) {
      return res.status(404).json({ error: "Linked workspace not found or access is denied." });
    }

    const newTopic = {
      id: crypto.randomUUID(),
      userId: req.userId,
      workspaceId,
      title: title.trim(),
      isPinned: false,
      tags: Array.isArray(tags) ? tags.map((t) => t.trim().toLowerCase().replace("#", "")).filter(Boolean) : [],
      revisionStatus: revisionStatus || "NOT_STARTED",
      richNotes: richNotes || "",
      codeSnippets: Array.isArray(codeSnippets) ? codeSnippets.map((cs) => ({
        id: cs.id || crypto.randomUUID(),
        code: cs.code || "",
        language: cs.language || "javascript",
        caption: cs.caption || "",
      })) : [],
      lastVisitedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    db.topics.push(newTopic);
    writeDB(db);
    res.status(201).json(newTopic);
  });

  app.put("/api/topics/:id", authenticate, (req: any, res) => {
    const { id } = req.params;
    const { title, isPinned, tags, revisionStatus, richNotes, codeSnippets, workspaceId } = req.body;

    const db = readDB();
    const topicIdx = db.topics.findIndex((t) => t.id === id && t.userId === req.userId);
    if (topicIdx === -1) {
      return res.status(404).json({ error: "Topic not found." });
    }

    const existing = db.topics[topicIdx];

    // If changing workspace, validate ownership
    let finalWorkspaceId = existing.workspaceId;
    if (workspaceId && workspaceId !== existing.workspaceId) {
      const workspaceExists = db.workspaces.some((w) => w.id === workspaceId && w.userId === req.userId);
      if (!workspaceExists) {
        return res.status(404).json({ error: "Target workspace not found." });
      }
      finalWorkspaceId = workspaceId;
    }

    db.topics[topicIdx] = {
      ...existing,
      workspaceId: finalWorkspaceId,
      title: title !== undefined ? title.trim() : existing.title,
      isPinned: isPinned !== undefined ? !!isPinned : existing.isPinned,
      tags: Array.isArray(tags) ? tags.map((t: string) => t.trim().toLowerCase().replace("#", "")).filter(Boolean) : existing.tags,
      revisionStatus: revisionStatus !== undefined ? revisionStatus : existing.revisionStatus,
      richNotes: richNotes !== undefined ? richNotes : existing.richNotes,
      codeSnippets: Array.isArray(codeSnippets) ? codeSnippets.map((cs: any) => ({
        id: cs.id || crypto.randomUUID(),
        code: cs.code || "",
        language: cs.language || "javascript",
        caption: cs.caption || "",
      })) : existing.codeSnippets,
    };

    writeDB(db);
    res.json(db.topics[topicIdx]);
  });

  app.delete("/api/topics/:id", authenticate, (req: any, res) => {
    const { id } = req.params;
    const db = readDB();

    const topicIdx = db.topics.findIndex((t) => t.id === id && t.userId === req.userId);
    if (topicIdx === -1) {
      return res.status(404).json({ error: "Topic not found." });
    }

    db.topics.splice(topicIdx, 1);
    writeDB(db);
    res.json({ message: "Topic deleted successfully." });
  });

  // Track the last visited timestamp on access
  app.post("/api/topics/:id/visit", authenticate, (req: any, res) => {
    const { id } = req.params;
    const db = readDB();

    const topicIdx = db.topics.findIndex((t) => t.id === id && t.userId === req.userId);
    if (topicIdx === -1) {
      return res.status(404).json({ error: "Topic not found." });
    }

    db.topics[topicIdx].lastVisitedAt = new Date().toISOString();
    writeDB(db);
    res.json(db.topics[topicIdx]);
  });

  // --- Vite Dev Middleware and Production Static Server ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[VaultDesk Engine] Running on http://127.0.0.1:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start VaultDesk server", error);
});
