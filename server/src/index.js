import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { Server } from "socket.io";
import { z } from "zod";

const PORT = Number(process.env.PORT || 5000);
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const JWT_SECRET = process.env.JWT_SECRET || "intellmeet-local-demo-secret";
if (
  process.env.NODE_ENV === "production" &&
  JWT_SECRET === "intellmeet-local-demo-secret"
)
  throw new Error("JWT_SECRET must be configured in production");
const now = new Date();
const id = () => crypto.randomUUID();
const clean = (value, max = 500) =>
  String(value ?? "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, max);
const auditLog = [];
const loginAttempts = new Map();
const audit = (req, action, target = "") => {
  auditLog.unshift({
    id: id(),
    action,
    target,
    actor: req.user?.email || clean(req.body?.email, 120) || "anonymous",
    ip: req.ip,
    at: new Date().toISOString(),
  });
  auditLog.splice(100);
};
const users = [
  {
    id: "u-admin",
    name: "Aarav Sharma",
    email: "admin@intellmeet.dev",
    password: bcrypt.hashSync("Admin123!", 10),
    role: "admin",
    initials: "AS",
  },
  {
    id: "u-maya",
    name: "Maya Patel",
    email: "maya@intellmeet.dev",
    password: bcrypt.hashSync("Demo123!", 10),
    role: "member",
    initials: "MP",
  },
];
const meetings = [
  {
    id: "m-daily",
    title: "Product design sync",
    description: "Review onboarding improvements and assign next steps.",
    date: new Date(now.getTime() + 36e5).toISOString(),
    duration: 45,
    status: "upcoming",
    hostId: "u-admin",
    participants: ["u-admin", "u-maya"],
    code: "DESIGN",
    notes: "",
    messages: [],
    transcript: [],
    summary: "",
  },
  {
    id: "m-retro",
    title: "Q2 growth retrospective",
    description: "What worked, what did not, and experiments for Q3.",
    date: new Date(now.getTime() - 864e5).toISOString(),
    duration: 60,
    status: "completed",
    hostId: "u-maya",
    participants: ["u-admin", "u-maya"],
    code: "GROWTH",
    notes: "Focus on onboarding activation.",
    messages: [],
    transcript: [
      "Maya: Activation improved after simplifying the invite flow.",
      "Aarav: We should test a guided workspace setup next.",
    ],
    summary:
      "The team reviewed Q2 growth, credited the simplified invite flow for improved activation, and agreed to test guided workspace setup.",
  },
];
const tasks = [
  {
    id: "t-1",
    title: "Prototype guided workspace setup",
    assignee: "Maya Patel",
    status: "in-progress",
    priority: "high",
    due: new Date(now.getTime() + 4 * 864e5).toISOString(),
    meetingId: "m-retro",
  },
  {
    id: "t-2",
    title: "Analyze onboarding drop-off",
    assignee: "Aarav Sharma",
    status: "todo",
    priority: "medium",
    due: new Date(now.getTime() + 2 * 864e5).toISOString(),
    meetingId: "m-retro",
  },
  {
    id: "t-3",
    title: "Publish Q2 learning memo",
    assignee: "Maya Patel",
    status: "done",
    priority: "low",
    due: new Date(now.getTime() - 864e5).toISOString(),
    meetingId: "m-retro",
  },
];
const notifications = [
  {
    id: "n-1",
    title: "Action item assigned",
    body: "Prototype guided workspace setup is assigned to you.",
    read: false,
    createdAt: new Date(now.getTime() - 45 * 60_000).toISOString(),
    userId: "u-maya",
  },
  {
    id: "n-2",
    title: "Meeting recap ready",
    body: "The Q2 growth retrospective recap is available.",
    read: false,
    createdAt: new Date(now.getTime() - 3 * 36e5).toISOString(),
    userId: "u-maya",
  },
];

const publicUser = ({ password, ...user }) => user;
const tokenFor = (user) =>
  jwt.sign({ sub: user.id, role: user.role, jti: id() }, JWT_SECRET, {
    expiresIn: "2h",
    issuer: "intellmeet-api",
    audience: "intellmeet-web",
  });
const auth = (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");
    const payload = jwt.verify(token, JWT_SECRET, {
      issuer: "intellmeet-api",
      audience: "intellmeet-web",
    });
    req.user = users.find((u) => u.id === payload.sub);
    if (!req.user) throw new Error();
    next();
  } catch {
    res.status(401).json({ message: "Authentication required" });
  }
};
const passwordRule = z
  .string()
  .min(10)
  .max(72)
  .regex(/[a-z]/, "Add a lowercase letter")
  .regex(/[A-Z]/, "Add an uppercase letter")
  .regex(/\d/, "Add a number")
  .regex(/[^A-Za-z0-9]/, "Add a symbol");
const loginSchema = z.object({
  email: z.string().email().max(120),
  password: z.string().min(6).max(72),
});
const meetingSchema = z.object({
  title: z
    .string()
    .min(3)
    .max(100)
    .transform((v) => clean(v, 100)),
  description: z
    .string()
    .max(500)
    .default("")
    .transform((v) => clean(v)),
  date: z.coerce.date().transform((v) => v.toISOString()),
  duration: z.coerce.number().int().min(15).max(480),
});
const optionalText = (schema) =>
  z.preprocess(
    (v) => (v === "" || v == null ? undefined : v),
    schema.optional(),
  );
const taskSchema = z.object({
  title: z
    .string()
    .min(3)
    .max(120)
    .transform((v) => clean(v, 120)),
  assignee: optionalText(
    z
      .string()
      .min(2)
      .max(60)
      .transform((v) => clean(v, 60)),
  ),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  due: z.preprocess(
    (v) => (v === "" || v == null ? undefined : v),
    z.coerce
      .date()
      .transform((v) => v.toISOString())
      .optional(),
  ),
  meetingId: z.preprocess(
    (v) => (v === "" || v == null ? null : v),
    z.string().max(100).nullable().optional(),
  ),
});
const taskUpdateSchema = z
  .object({
    title: optionalText(
      z
        .string()
        .min(3)
        .max(120)
        .transform((v) => clean(v, 120)),
    ),
    assignee: optionalText(
      z
        .string()
        .min(2)
        .max(60)
        .transform((v) => clean(v, 60)),
    ),
    status: z.enum(["todo", "in-progress", "done"]).optional(),
    priority: z.enum(["low", "medium", "high"]).optional(),
    due: z
      .preprocess(
        (v) => (v === "" || v == null ? undefined : v),
        z.coerce
          .date()
          .transform((v) => v.toISOString())
          .optional(),
      )
      .optional(),
  })
  .strict();
const meetingUpdateSchema = z
  .object({
    notes: z
      .string()
      .max(5000)
      .transform((v) => clean(v, 5000))
      .optional(),
    status: z.enum(["upcoming", "live", "completed", "cancelled"]).optional(),
    title: z
      .string()
      .min(3)
      .max(100)
      .transform((v) => clean(v, 100))
      .optional(),
    description: z
      .string()
      .max(500)
      .transform((v) => clean(v, 500))
      .optional(),
  })
  .strict();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: CLIENT_URL, credentials: true },
});
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.set("trust proxy", 1);
app.use((req, res, next) => {
  req.id = id();
  res.setHeader("X-Request-Id", req.id);
  res.setHeader(
    "Permissions-Policy",
    "camera=(self), microphone=(self), display-capture=(self)",
  );
  next();
});
app.use(
  "/api",
  rateLimit({
    windowMs: 60_000,
    limit: 180,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);
app.use(
  "/api/auth",
  rateLimit({
    windowMs: 15 * 60_000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);
app.get("/health", (_, res) =>
  res.json({
    status: "ok",
    mode: process.env.MONGODB_URI ? "mongodb" : "demo-memory",
    timestamp: new Date().toISOString(),
  }),
);
app.post("/api/auth/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Enter a valid email and password" });
  const key = `${req.ip}:${parsed.data.email.toLowerCase()}`;
  const attempt = loginAttempts.get(key);
  if (attempt?.lockedUntil > Date.now())
    return res
      .status(429)
      .json({ message: "Too many failed attempts. Try again in 15 minutes." });
  const user = users.find(
    (u) => u.email.toLowerCase() === parsed.data.email.toLowerCase(),
  );
  if (!user || !(await bcrypt.compare(parsed.data.password, user.password))) {
    const failures = (attempt?.failures || 0) + 1;
    loginAttempts.set(key, {
      failures,
      lockedUntil: failures >= 5 ? Date.now() + 15 * 60_000 : 0,
    });
    audit(req, "auth.login.failed");
    return res.status(401).json({ message: "Invalid email or password" });
  }
  loginAttempts.delete(key);
  req.user = user;
  audit(req, "auth.login.success");
  res.json({ token: tokenFor(user), user: publicUser(user) });
});
app.post("/api/auth/register", async (req, res) => {
  const schema = z.object({
    email: z.string().email().max(120),
    password: passwordRule,
    name: z
      .string()
      .min(2)
      .max(60)
      .transform((v) => clean(v, 60)),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: "Check your registration details" });
  if (
    users.some((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase())
  )
    return res.status(409).json({ message: "Email already registered" });
  const user = {
    id: id(),
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    password: await bcrypt.hash(parsed.data.password, 10),
    role: "member",
    initials: parsed.data.name
      .split(" ")
      .map((x) => x[0])
      .join("")
      .slice(0, 2)
      .toUpperCase(),
  };
  users.push(user);
  req.user = user;
  audit(req, "auth.register");
  res.status(201).json({ token: tokenFor(user), user: publicUser(user) });
});
app.get("/api/auth/me", auth, (req, res) => res.json(publicUser(req.user)));
app.patch("/api/auth/profile", auth, async (req, res) => {
  const name = clean(req.body.name, 60);
  if (name.length < 2)
    return res.status(400).json({ message: "Enter a valid name" });
  if (req.body.currentPassword || req.body.newPassword) {
    if (
      !(await bcrypt.compare(
        String(req.body.currentPassword || ""),
        req.user.password,
      ))
    )
      return res.status(400).json({ message: "Current password is incorrect" });
    const parsed = passwordRule.safeParse(req.body.newPassword);
    if (!parsed.success)
      return res.status(400).json({ message: parsed.error.issues[0].message });
    req.user.password = await bcrypt.hash(parsed.data, 12);
    audit(req, "account.password.changed");
  }
  req.user.name = name;
  req.user.initials = name
    .split(" ")
    .map((x) => x[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  audit(req, "account.profile.updated");
  res.json({ user: publicUser(req.user), token: tokenFor(req.user) });
});
app.get("/api/users", auth, (_, res) => res.json(users.map(publicUser)));
app.get("/api/meetings", auth, (req, res) => {
  const query = clean(req.query.q, 100).toLowerCase();
  const result = query
    ? meetings.filter((m) =>
        `${m.title} ${m.description} ${m.code}`.toLowerCase().includes(query),
      )
    : meetings;
  res.json([...result].sort((a, b) => new Date(b.date) - new Date(a.date)));
});
app.post("/api/meetings", auth, (req, res) => {
  const parsed = meetingSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: "Check the meeting details" });
  const meeting = {
    id: id(),
    ...parsed.data,
    status: "upcoming",
    hostId: req.user.id,
    participants: [req.user.id],
    code: Math.random().toString(36).slice(2, 8).toUpperCase(),
    notes: "",
    messages: [],
    transcript: [],
    summary: "",
  };
  meetings.push(meeting);
  audit(req, "meeting.created", meeting.id);
  io.emit("meeting:created", meeting);
  res.status(201).json(meeting);
});
app.get("/api/meetings/:id", auth, (req, res) => {
  const meeting = meetings.find(
    (m) => m.id === req.params.id || m.code === req.params.id.toUpperCase(),
  );
  if (!meeting) return res.status(404).json({ message: "Meeting not found" });
  res.json(meeting);
});
app.post("/api/meetings/:id/join", auth, (req, res) => {
  const meeting = meetings.find(
    (m) => m.id === req.params.id || m.code === req.params.id.toUpperCase(),
  );
  if (!meeting) return res.status(404).json({ message: "Meeting not found" });
  if (meeting.status === "cancelled")
    return res.status(409).json({ message: "This meeting was cancelled" });
  if (!meeting.participants.includes(req.user.id))
    meeting.participants.push(req.user.id);
  audit(req, "meeting.joined", meeting.id);
  res.json(meeting);
});
app.patch("/api/meetings/:id", auth, (req, res) => {
  const meeting = meetings.find((m) => m.id === req.params.id);
  if (!meeting) return res.status(404).json({ message: "Meeting not found" });
  const parsed = meetingUpdateSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: parsed.error.issues[0].message });
  if (
    parsed.data.status &&
    meeting.hostId !== req.user.id &&
    req.user.role !== "admin"
  )
    return res
      .status(403)
      .json({ message: "Only the host can change meeting status" });
  Object.assign(meeting, parsed.data);
  audit(req, "meeting.updated", meeting.id);
  io.to(meeting.id).emit("meeting:updated", meeting);
  res.json(meeting);
});
app.delete("/api/meetings/:id", auth, (req, res) => {
  const index = meetings.findIndex((m) => m.id === req.params.id);
  if (index < 0) return res.status(404).json({ message: "Meeting not found" });
  if (meetings[index].hostId !== req.user.id && req.user.role !== "admin")
    return res
      .status(403)
      .json({ message: "Only the host can cancel this meeting" });
  meetings[index].status = "cancelled";
  audit(req, "meeting.cancelled", meetings[index].id);
  res.status(204).end();
});
app.post("/api/meetings/:id/summarize", auth, (req, res) => {
  const meeting = meetings.find((m) => m.id === req.params.id);
  if (!meeting) return res.status(404).json({ message: "Meeting not found" });
  const text = [...meeting.transcript, meeting.notes].filter(Boolean).join(" ");
  meeting.summary = text
    ? `The team discussed ${meeting.title.toLowerCase()}. Key context: ${text.slice(0, 280)}${text.length > 280 ? "..." : ""}`
    : `The ${meeting.title} meeting concluded. Add transcript entries or shared notes to generate a richer summary.`;
  const action = {
    id: id(),
    title: `Follow up on ${meeting.title}`,
    assignee: req.user.name,
    status: "todo",
    priority: "medium",
    due: new Date(Date.now() + 3 * 864e5).toISOString(),
    meetingId: meeting.id,
  };
  if (!tasks.some((t) => t.meetingId === meeting.id)) tasks.push(action);
  res.json({
    summary: meeting.summary,
    actionItems: tasks.filter((t) => t.meetingId === meeting.id),
  });
});
app.get("/api/tasks", auth, (_, res) => res.json(tasks));
app.post("/api/tasks", auth, (req, res) => {
  const parsed = taskSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: parsed.error.issues[0].message });
  const task = {
    id: id(),
    ...parsed.data,
    assignee: parsed.data.assignee || req.user.name,
    status: "todo",
    due: parsed.data.due || new Date(Date.now() + 7 * 864e5).toISOString(),
    meetingId: parsed.data.meetingId || null,
  };
  tasks.push(task);
  io.emit("task:created", task);
  res.status(201).json(task);
});
app.patch("/api/tasks/:id", auth, (req, res) => {
  const task = tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ message: "Task not found" });
  const parsed = taskUpdateSchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ message: parsed.error.issues[0].message });
  Object.assign(task, parsed.data);
  io.emit("task:updated", task);
  res.json(task);
});
app.delete("/api/tasks/:id", auth, (req, res) => {
  const index = tasks.findIndex((t) => t.id === req.params.id);
  if (index < 0) return res.status(404).json({ message: "Task not found" });
  tasks.splice(index, 1);
  audit(req, "task.deleted", req.params.id);
  res.status(204).end();
});
app.get("/api/notifications", auth, (req, res) =>
  res.json(notifications.filter((n) => n.userId === req.user.id)),
);
app.patch("/api/notifications/:id/read", auth, (req, res) => {
  const item = notifications.find(
    (n) => n.id === req.params.id && n.userId === req.user.id,
  );
  if (!item) return res.status(404).json({ message: "Notification not found" });
  item.read = true;
  res.json(item);
});
app.get("/api/admin/audit", auth, (req, res) =>
  req.user.role === "admin"
    ? res.json(auditLog)
    : res.status(403).json({ message: "Admin access required" }),
);
app.get("/api/analytics", auth, (_, res) => {
  const complete = meetings.filter((m) => m.status === "completed").length;
  res.json({
    totalMeetings: meetings.length,
    meetingHours:
      Math.round(meetings.reduce((n, m) => n + m.duration, 0) / 6) / 10,
    actionCompletion: Math.round(
      (tasks.filter((t) => t.status === "done").length /
        Math.max(tasks.length, 1)) *
        100,
    ),
    participants: new Set(meetings.flatMap((m) => m.participants)).size,
    weekly: [4, 7, 5, 9, 6, 8, meetings.length],
    completedMeetings: complete,
  });
});

io.use((socket, next) => {
  try {
    const payload = jwt.verify(socket.handshake.auth.token, JWT_SECRET, {
      issuer: "intellmeet-api",
      audience: "intellmeet-web",
    });
    socket.user = users.find((u) => u.id === payload.sub);
    socket.user ? next() : next(new Error("Unauthorized"));
  } catch {
    next(new Error("Unauthorized"));
  }
});
io.on("connection", (socket) => {
  socket.on("room:join", ({ meetingId }) => {
    const meeting = meetings.find((m) => m.id === clean(meetingId, 100));
    if (!meeting)
      return socket.emit("room:error", { message: "Meeting not found" });
    if (meeting.status === "cancelled")
      return socket.emit("room:error", {
        message: "This meeting was cancelled",
      });
    socket.join(meeting.id);
    socket.data.meetingId = meeting.id;
    socket.to(meeting.id).emit("participant:joined", {
      socketId: socket.id,
      user: publicUser(socket.user),
    });
    const members = [...(io.sockets.adapter.rooms.get(meeting.id) || [])].map(
      (socketId) => ({
        socketId,
        user: publicUser(io.sockets.sockets.get(socketId)?.user || socket.user),
      }),
    );
    io.to(meeting.id).emit("participants", members);
  });
  socket.on("signal", ({ to, data }) =>
    io
      .to(to)
      .emit("signal", { from: socket.id, data, user: publicUser(socket.user) }),
  );
  socket.on("chat:send", ({ meetingId, text }) => {
    const safeText = clean(text, 1000);
    if (!safeText || socket.data.meetingId !== meetingId) return;
    const message = {
      id: id(),
      text: safeText,
      sender: socket.user.name,
      userId: socket.user.id,
      sentAt: new Date().toISOString(),
    };
    meetings.find((m) => m.id === meetingId)?.messages.push(message);
    io.to(meetingId).emit("chat:message", message);
  });
  socket.on("transcript:add", ({ meetingId, text }) => {
    const safeText = clean(text, 500);
    if (!safeText || socket.data.meetingId !== meetingId) return;
    meetings
      .find((m) => m.id === meetingId)
      ?.transcript.push(`${socket.user.name}: ${safeText}`);
    io.to(meetingId).emit("transcript:line", {
      speaker: socket.user.name,
      text: safeText,
    });
  });
  socket.on("disconnect", () => {
    const room = socket.data.meetingId;
    if (room) io.to(room).emit("participant:left", { socketId: socket.id });
  });
});

const dist = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../client/dist",
);
app.use(express.static(dist));
app.use((req, res, next) =>
  req.path.startsWith("/api")
    ? next()
    : res.sendFile(path.join(dist, "index.html"), (err) => err && next()),
);
if (process.env.MONGODB_URI)
  mongoose
    .connect(process.env.MONGODB_URI)
    .then(() => console.log("MongoDB connected"))
    .catch((error) =>
      console.error(
        "MongoDB unavailable; demo store remains active:",
        error.message,
      ),
    );
httpServer
  .listen(PORT)
  .on("listening", () =>
    console.log(`IntelliMeet API running on http://localhost:${PORT}`),
  )
  .on("error", (err) => {
    if (err && err.code === "EADDRINUSE") {
      console.error(
        `Port ${PORT} is already in use. Stop the other process or set the PORT environment variable to a different port.`,
      );
      process.exit(1);
    }
    // rethrow unexpected errors
    throw err;
  });
