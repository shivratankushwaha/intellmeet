import { FormEvent, useEffect, useRef, useState } from "react";
import {
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { create } from "zustand";
import { io, Socket } from "socket.io-client";
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  Download,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  MoreHorizontal,
  Plus,
  Radio,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Users,
  Video,
  VideoOff,
  WandSparkles,
  X,
} from "lucide-react";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  initials: string;
};
type Meeting = {
  id: string;
  title: string;
  description: string;
  date: string;
  duration: number;
  status: string;
  hostId: string;
  participants: string[];
  code: string;
  notes: string;
  messages: Message[];
  transcript: string[];
  summary: string;
};
type Task = {
  id: string;
  title: string;
  assignee: string;
  status: string;
  priority: string;
  due: string;
  meetingId?: string;
};
type Message = {
  id: string;
  text: string;
  sender: string;
  userId: string;
  sentAt: string;
};
type Notification = {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};
type Auth = {
  token: string | null;
  user: User | null;
  set: (token: string, user: User) => void;
  logout: () => void;
};
const readStoredAuth = () => {
  try {
    const stored = localStorage.getItem("intellmeet-auth");
    return stored ? JSON.parse(stored) : {};
  } catch {
    localStorage.removeItem("intellmeet-auth");
    return {};
  }
};
const parsed = readStoredAuth();
const useAuth = create<Auth>((set) => ({
  token: parsed.token || null,
  user: parsed.user || null,
  set: (token, user) => {
    localStorage.setItem("intellmeet-auth", JSON.stringify({ token, user }));
    set({ token, user });
  },
  logout: () => {
    localStorage.removeItem("intellmeet-auth");
    set({ token: null, user: null });
  },
}));
const API = import.meta.env.VITE_API_URL || "";
const api = async <T,>(path: string, options: RequestInit = {}): Promise<T> => {
  const token = useAuth.getState().token;
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    if (response.status === 401) useAuth.getState().logout();
    throw new Error(
      (await response.json().catch(() => ({}))).message ||
        "Something went wrong",
    );
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
};
const dateText = (date: string) =>
  new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
const todayLabel = new Intl.DateTimeFormat("en", {
  weekday: "long",
  month: "long",
  day: "numeric",
}).format(new Date());
const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    window.prompt("Copy this text:", text);
  }
};

function Login() {
  const setAuth = useAuth((s) => s.set);
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result = await api<{ token: string; user: User }>(
        `/api/auth/${mode}`,
        { method: "POST", body: JSON.stringify(data) },
      );
      setAuth(result.token, result.user);
      navigate("/");
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <div className="auth-page">
      <div className="auth-visual">
        <div className="brand light">
          <Logo /> IntelliMeet
        </div>
        <div className="orb orb-one" />
        <div className="orb orb-two" />
        <div className="auth-copy">
          <span className="eyebrow">AI-powered collaboration</span>
          <h1>Turn every conversation into progress.</h1>
          <p>
            Meet, capture decisions, and move work forward - all in one calm,
            intelligent workspace.
          </p>
          <div className="quote">
            <div className="avatar coral">MP</div>
            <p>
              “Our meetings finally end with clarity, owners, and momentum.”
              <small>Maya Patel · Product Lead</small>
            </p>
          </div>
        </div>
      </div>
      <main className="auth-card">
        <div className="mobile-brand">
          <Logo /> IntelliMeet
        </div>
        <span className="eyebrow purple">WELCOME BACK</span>
        <h2>
          {mode === "login"
            ? "Sign in to your workspace"
            : "Create your workspace account"}
        </h2>
        <p className="muted">
          {mode === "login"
            ? "Your meetings, notes, and action items are waiting."
            : "Start turning meetings into measurable progress."}
        </p>
        <form onSubmit={submit}>
          {mode === "register" && (
            <label>
              Full name
              <input name="name" placeholder="Your name" required />
            </label>
          )}
          <label>
            Work email
            <input
              name="email"
              type="email"
              defaultValue={mode === "login" ? "maya@intellmeet.dev" : ""}
              placeholder="you@company.com"
              required
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              defaultValue={mode === "login" ? "Demo123!" : ""}
              placeholder={
                mode === "login"
                  ? "Your password"
                  : "10+ chars, upper/lower, number & symbol"
              }
              required
              minLength={mode === "login" ? 6 : 10}
            />
          </label>
          {error && <div className="error">{error}</div>}
          <button className="button primary full">
            {mode === "login" ? "Sign in" : "Create account"}{" "}
            <ChevronRight size={18} />
          </button>
        </form>
        <p className="switch">
          {mode === "login" ? "New to IntelliMeet?" : "Already registered?"}{" "}
          <button
            onClick={() => setMode(mode === "login" ? "register" : "login")}
          >
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </p>
        <div className="demo-note">
          <ShieldCheck size={16} /> Protected by rate limits, strong password
          rules and expiring sessions
        </div>
      </main>
    </div>
  );
}
function Logo() {
  return (
    <span className="logo">
      <span />
      <span />
      <span />
    </span>
  );
}
function Layout({ children }: { children: React.ReactNode }) {
  const user = useAuth((s) => s.user)!;
  const logout = useAuth((s) => s.logout);
  const navigate = useNavigate();
  const query = useQueryClient();
  const [open, setOpen] = useState(false);
  const [noticesOpen, setNoticesOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { data: notices = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api<Notification[]>("/api/notifications"),
  });
  const markRead = async (notice: Notification) => {
    if (!notice.read)
      await api(`/api/notifications/${notice.id}/read`, { method: "PATCH" });
    query.invalidateQueries({ queryKey: ["notifications"] });
  };
  const nav = [
    { to: "/", icon: LayoutDashboard, label: "Overview" },
    { to: "/meetings", icon: Video, label: "Meetings" },
    { to: "/tasks", icon: ListTodo, label: "Action items" },
    { to: "/analytics", icon: BarChart3, label: "Insights" },
  ];
  return (
    <div className="app-shell">
      <aside className={open ? "sidebar open" : "sidebar"}>
        <div className="brand">
          <Logo /> IntelliMeet
          <button className="icon-button close" onClick={() => setOpen(false)}>
            <X size={20} />
          </button>
        </div>
        <nav>
          {nav.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setOpen(false)}
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <NavLink to="/settings">
            <Settings size={19} /> Settings
          </NavLink>
          <div className="profile">
            <div className="avatar">{user.initials}</div>
            <div>
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </div>
            <button className="icon-button" title="Sign out" onClick={logout}>
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      <section className="main">
        <header className="topbar">
          <button className="icon-button menu" onClick={() => setOpen(true)}>
            <Menu />
          </button>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (search.trim())
                navigate(`/meetings?q=${encodeURIComponent(search.trim())}`);
            }}
          >
            <Search size={17} />
            <input
              aria-label="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search meetings, codes, or topics..."
            />
          </form>
          <div className="top-actions">
            <div className="notification-wrap">
              <button
                className="icon-button notification"
                aria-label="Notifications"
                onClick={() => setNoticesOpen((v) => !v)}
              >
                <Bell size={19} />
                {notices.some((n) => !n.read) && <i />}
              </button>
              {noticesOpen && (
                <div className="notification-popover">
                  <div className="popover-title">
                    <strong>Notifications</strong>
                    <span>{notices.filter((n) => !n.read).length} unread</span>
                  </div>
                  {notices.length ? (
                    notices.map((n) => (
                      <button
                        key={n.id}
                        className={n.read ? "notice read" : "notice"}
                        onClick={() => markRead(n)}
                      >
                        <span />
                        <div>
                          <strong>{n.title}</strong>
                          <p>{n.body}</p>
                          <small>{dateText(n.createdAt)}</small>
                        </div>
                      </button>
                    ))
                  ) : (
                    <p className="popover-empty">You’re all caught up.</p>
                  )}
                </div>
              )}
            </div>
            <NavLink to="/settings" className="avatar small">
              {user.initials}
            </NavLink>
          </div>
        </header>
        {children}
      </section>
    </div>
  );
}
function Dashboard() {
  const user = useAuth((s) => s.user)!;
  const { data: meetings = [] } = useQuery({
    queryKey: ["meetings"],
    queryFn: () => api<Meeting[]>("/api/meetings"),
  });
  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => api<Task[]>("/api/tasks"),
  });
  const next = meetings.find((m) => m.status === "upcoming");
  return (
    <Page>
      <div className="page-heading">
        <div>
          <p className="eyebrow purple">{todayLabel.toUpperCase()}</p>
          <h1>
            Good morning, {user.name.split(" ")[0]} <span>👋</span>
          </h1>
          <p>Here’s what’s happening across your workspace.</p>
        </div>
        <NewMeeting />
      </div>
      <section className="hero-grid">
        <div className="next-meeting">
          <div className="glow" />
          <div className="live-label">
            <Radio size={13} /> YOUR NEXT MEETING
          </div>
          {next ? (
            <>
              <h2>{next.title}</h2>
              <p>{next.description}</p>
              <div className="meeting-meta">
                <span>
                  <Clock3 size={16} /> {dateText(next.date)} · {next.duration}{" "}
                  min
                </span>
                <span>
                  <Users size={16} /> {next.participants.length} participants
                </span>
              </div>
              <div className="hero-actions">
                <NavLink className="button white" to={`/room/${next.id}`}>
                  <Video size={17} /> Join meeting
                </NavLink>
                <button
                  className="button ghost"
                  onClick={() => copyText(next.code)}
                >
                  <Copy size={16} /> Copy link
                </button>
              </div>
            </>
          ) : (
            <p>No upcoming meeting. Enjoy the focus time.</p>
          )}
        </div>
        <div className="ai-card">
          <div className="ai-icon">
            <WandSparkles />
          </div>
          <span className="eyebrow purple">MEETING INTELLIGENCE</span>
          <h3>Your AI meeting copilot</h3>
          <p>
            Automatic notes, concise summaries, and action items - ready when
            the call ends.
          </p>
          <div className="ai-list">
            <span>
              <CheckCircle2 /> Live transcription
            </span>
            <span>
              <CheckCircle2 /> Smart summaries
            </span>
            <span>
              <CheckCircle2 /> Owner-aware action items
            </span>
          </div>
        </div>
      </section>
      <section className="stats">
        <Stat
          icon={Video}
          label="Meetings this week"
          value={String(meetings.length)}
          trend="+14%"
        />
        <Stat icon={Clock3} label="Hours reclaimed" value="6.4h" trend="+22%" />
        <Stat
          icon={CheckCircle2}
          label="Actions completed"
          value={`${Math.round((tasks.filter((t) => t.status === "done").length / Math.max(tasks.length, 1)) * 100)}%`}
          trend="+8%"
        />
        <Stat icon={Users} label="Active teammates" value="18" trend="+3" />
      </section>
      <section className="content-grid">
        <div className="panel">
          <PanelTitle title="Upcoming meetings" to="/meetings" />
          {meetings
            .filter((m) => m.status === "upcoming")
            .slice(0, 3)
            .map((m) => (
              <MeetingRow key={m.id} meeting={m} />
            ))}
        </div>
        <div className="panel">
          <PanelTitle title="Your action items" to="/tasks" />
          {tasks
            .filter((t) => t.status !== "done")
            .slice(0, 4)
            .map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
        </div>
      </section>
    </Page>
  );
}
function Stat({
  icon: Icon,
  label,
  value,
  trend,
}: {
  icon: typeof Video;
  label: string;
  value: string;
  trend: string;
}) {
  return (
    <div className="stat">
      <div className="stat-icon">
        <Icon />
      </div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
      <span>{trend}</span>
    </div>
  );
}
function PanelTitle({ title, to }: { title: string; to: string }) {
  return (
    <div className="panel-title">
      <h3>{title}</h3>
      <NavLink to={to}>
        View all <ChevronRight size={15} />
      </NavLink>
    </div>
  );
}
function MeetingRow({ meeting }: { meeting: Meeting }) {
  return (
    <div className="meeting-row">
      <div className="date-block">
        <strong>{new Date(meeting.date).getDate()}</strong>
        <small>
          {new Date(meeting.date)
            .toLocaleString("en", { month: "short" })
            .toUpperCase()}
        </small>
      </div>
      <div>
        <strong>{meeting.title}</strong>
        <span>
          {dateText(meeting.date)} · {meeting.duration} min
        </span>
      </div>
      <NavLink className="mini-button" to={`/room/${meeting.id}`}>
        <Video size={15} /> Join
      </NavLink>
    </div>
  );
}
function TaskRow({ task }: { task: Task }) {
  return (
    <div className="task-row">
      <span className={`priority ${task.priority}`} />
      <div>
        <strong>{task.title}</strong>
        <span>
          {task.assignee} · Due{" "}
          {new Date(task.due).toLocaleDateString("en", {
            month: "short",
            day: "numeric",
          })}
        </span>
      </div>
      <span className="status">{task.status.replace("-", " ")}</span>
    </div>
  );
}
function NewMeeting() {
  const [open, setOpen] = useState(false);
  const query = useQueryClient();
  const mutation = useMutation({
    mutationFn: (data: object) =>
      api<Meeting>("/api/meetings", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      query.invalidateQueries({ queryKey: ["meetings"] });
      setOpen(false);
    },
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    mutation.mutate(Object.fromEntries(new FormData(e.currentTarget)));
  };
  return (
    <>
      <button className="button primary" onClick={() => setOpen(true)}>
        <Plus size={18} /> New meeting
      </button>
      {open && (
        <div className="modal-backdrop" onMouseDown={() => setOpen(false)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <button
              className="icon-button modal-close"
              onClick={() => setOpen(false)}
            >
              <X />
            </button>
            <span className="eyebrow purple">SCHEDULE</span>
            <h2>Create a meeting</h2>
            <form onSubmit={submit}>
              <label>
                Meeting title
                <input
                  name="title"
                  placeholder="Weekly product sync"
                  required
                  minLength={3}
                  maxLength={100}
                />
              </label>
              <label>
                Description
                <textarea
                  name="description"
                  placeholder="Add a clear agenda so attendees can prepare."
                  maxLength={500}
                />
              </label>
              <div className="form-row">
                <label>
                  Date and time
                  <input
                    name="date"
                    type="datetime-local"
                    min={new Date(
                      Date.now() - new Date().getTimezoneOffset() * 60000,
                    )
                      .toISOString()
                      .slice(0, 16)}
                    required
                  />
                </label>
                <label>
                  Duration
                  <select name="duration" defaultValue="45">
                    <option value="30">30 min</option>
                    <option value="45">45 min</option>
                    <option value="60">60 min</option>
                    <option value="90">90 min</option>
                  </select>
                </label>
              </div>
              {mutation.error && (
                <div className="error">{mutation.error.message}</div>
              )}
              <button
                className="button primary full"
                disabled={mutation.isPending}
              >
                {mutation.isPending ? "Creating..." : "Create meeting"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
function JoinMeeting() {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const join = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const meeting = await api<Meeting>(
        `/api/meetings/${encodeURIComponent(code.trim().toUpperCase())}/join`,
        { method: "POST" },
      );
      navigate(`/room/${meeting.id}`);
    } catch (err) {
      setError((err as Error).message);
    }
  };
  return (
    <>
      <button className="button secondary" onClick={() => setOpen(true)}>
        <Video size={17} /> Join with code
      </button>
      {open && (
        <div className="modal-backdrop" onMouseDown={() => setOpen(false)}>
          <div
            className="modal compact-modal"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <button
              className="icon-button modal-close"
              onClick={() => setOpen(false)}
            >
              <X />
            </button>
            <span className="eyebrow purple">QUICK JOIN</span>
            <h2>Enter meeting code</h2>
            <p className="muted">
              Ask the host for the six-character meeting code.
            </p>
            <form onSubmit={join}>
              <input
                className="code-input"
                value={code}
                onChange={(e) =>
                  setCode(
                    e.target.value
                      .replace(/[^a-z0-9]/gi, "")
                      .slice(0, 8)
                      .toUpperCase(),
                  )
                }
                placeholder="DESIGN"
                aria-label="Meeting code"
                autoFocus
                required
              />
              {error && <div className="error">{error}</div>}
              <button className="button primary full">Join securely</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
function Meetings() {
  const location = useLocation();
  const search = new URLSearchParams(location.search).get("q") || "";
  const { data = [] } = useQuery({
    queryKey: ["meetings", search],
    queryFn: () =>
      api<Meeting[]>(
        `/api/meetings${search ? `?q=${encodeURIComponent(search)}` : ""}`,
      ),
  });
  const [filter, setFilter] = useState("all");
  return (
    <Page>
      <div className="page-heading">
        <div>
          <span className="eyebrow purple">COLLABORATE</span>
          <h1>{search ? `Results for “${search}”` : "Meetings"}</h1>
          <p>
            {search
              ? `${data.length} matching meetings`
              : "Plan conversations and revisit what mattered."}
          </p>
        </div>
        <div className="heading-actions">
          <JoinMeeting />
          <NewMeeting />
        </div>
      </div>
      <div className="tabs">
        {["all", "upcoming", "completed", "cancelled"].map((x) => (
          <button
            className={filter === x ? "active" : ""}
            onClick={() => setFilter(x)}
            key={x}
          >
            {x}
          </button>
        ))}
      </div>
      <div className="meeting-cards">
        {data
          .filter((m) => filter === "all" || m.status === filter)
          .map((m) => (
            <article className="meeting-card" key={m.id}>
              <div className="card-top">
                <span className={`badge ${m.status}`}>{m.status}</span>
                <button
                  className="icon-button"
                  title="Copy secure meeting link"
                  onClick={() =>
                    copyText(`${window.location.origin}/room/${m.id}`)
                  }
                >
                  <Copy size={17} />
                </button>
              </div>
              <h3>{m.title}</h3>
              <p>{m.description}</p>
              <div className="meeting-details">
                <span>
                  <CalendarDays /> {dateText(m.date)}
                </span>
                <span>
                  <Clock3 /> {m.duration} minutes
                </span>
                <span>
                  <Users /> {m.participants.length} participants
                </span>
              </div>
              {m.summary && (
                <div className="summary-preview">
                  <Bot /> <p>{m.summary}</p>
                </div>
              )}
              <div className="card-footer">
                <button className="copy-code" onClick={() => copyText(m.code)}>
                  Code: <strong>{m.code}</strong> <Copy size={12} />
                </button>
                {m.status !== "cancelled" && (
                  <NavLink
                    className="button primary compact"
                    to={`/room/${m.id}`}
                  >
                    {m.status === "completed" ? "Open recap" : "Join"}{" "}
                    <ChevronRight size={16} />
                  </NavLink>
                )}
              </div>
            </article>
          ))}
      </div>
      {data.length === 0 && (
        <div className="empty-state">
          <Search />
          <h3>No meetings found</h3>
          <p>Try a different keyword or create a new meeting.</p>
        </div>
      )}
    </Page>
  );
}
function AddTask() {
  const [open, setOpen] = useState(false);
  const query = useQueryClient();
  const mutation = useMutation({
    mutationFn: (body: object) =>
      api("/api/tasks", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      query.invalidateQueries({ queryKey: ["tasks"] });
      setOpen(false);
    },
  });
  return (
    <>
      <button className="button primary" onClick={() => setOpen(true)}>
        <Plus size={17} /> Add action item
      </button>
      {open && (
        <div className="modal-backdrop" onMouseDown={() => setOpen(false)}>
          <div
            className="modal compact-modal"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <button
              className="icon-button modal-close"
              onClick={() => setOpen(false)}
            >
              <X />
            </button>
            <span className="eyebrow purple">FOLLOW THROUGH</span>
            <h2>New action item</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                mutation.mutate(
                  Object.fromEntries(new FormData(e.currentTarget)),
                );
              }}
            >
              <label>
                Task
                <input
                  name="title"
                  placeholder="Prepare the onboarding experiment"
                  required
                  minLength={3}
                />
              </label>
              <label>
                Assignee
                <input name="assignee" placeholder="Maya Patel" />
              </label>
              <div className="form-row">
                <label>
                  Priority
                  <select name="priority" defaultValue="medium">
                    <option>low</option>
                    <option>medium</option>
                    <option>high</option>
                  </select>
                </label>
                <label>
                  Due date
                  <input name="due" type="datetime-local" />
                </label>
              </div>
              {mutation.error && (
                <div className="error">{mutation.error.message}</div>
              )}
              <button
                className="button primary full"
                disabled={mutation.isPending}
              >
                Create action item
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
function Tasks() {
  const query = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => api<Task[]>("/api/tasks"),
  });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api(`/api/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => query.invalidateQueries({ queryKey: ["tasks"] }),
  });
  const columns = [
    { id: "todo", label: "To do" },
    { id: "in-progress", label: "In progress" },
    { id: "done", label: "Done" },
  ];
  const remove = async (id: string) => {
    if (!confirm("Delete this action item?")) return;
    await api(`/api/tasks/${id}`, { method: "DELETE" });
    query.invalidateQueries({ queryKey: ["tasks"] });
  };
  return (
    <Page>
      <div className="page-heading">
        <div>
          <span className="eyebrow purple">MOVE WORK FORWARD</span>
          <h1>Action items</h1>
          <p>Every decision has an owner and a next step.</p>
        </div>
        <AddTask />
      </div>
      <div className="board">
        {columns.map((c) => (
          <section className="board-column" key={c.id}>
            <div className="column-title">
              <h3>{c.label}</h3>
              <span>{data.filter((t) => t.status === c.id).length}</span>
            </div>
            {data
              .filter((t) => t.status === c.id)
              .map((t) => (
                <article className="task-card" key={t.id}>
                  <div className="task-card-top">
                    <span className={`badge priority-badge ${t.priority}`}>
                      {t.priority}
                    </span>
                    <button
                      className="icon-button"
                      title="Delete task"
                      onClick={() => remove(t.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <h4>{t.title}</h4>
                  <p>
                    <CalendarDays /> Due {new Date(t.due).toLocaleDateString()}
                  </p>
                  <div className="task-footer">
                    <span className="avatar tiny">
                      {t.assignee
                        .split(" ")
                        .map((x) => x[0])
                        .join("")}
                    </span>
                    <select
                      value={t.status}
                      aria-label="Task status"
                      onChange={(e) =>
                        update.mutate({ id: t.id, status: e.target.value })
                      }
                    >
                      {columns.map((o) => (
                        <option value={o.id} key={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </article>
              ))}
          </section>
        ))}
      </div>
    </Page>
  );
}
function Analytics() {
  const { data } = useQuery({
    queryKey: ["analytics"],
    queryFn: () =>
      api<{
        totalMeetings: number;
        meetingHours: number;
        actionCompletion: number;
        participants: number;
        weekly: number[];
      }>("/api/analytics"),
  });
  const weekly = data?.weekly || [0];
  return (
    <Page>
      <div className="page-heading">
        <div>
          <span className="eyebrow purple">WORKSPACE HEALTH</span>
          <h1>Insights</h1>
          <p>Understand how meetings translate into momentum.</p>
        </div>
        <button className="button secondary">
          Last 7 days <ChevronRight size={16} />
        </button>
      </div>
      <section className="stats analytics-stats">
        <Stat
          icon={Video}
          label="Total meetings"
          value={String(data?.totalMeetings || 0)}
          trend="+14%"
        />
        <Stat
          icon={Clock3}
          label="Meeting hours"
          value={`${data?.meetingHours || 0}h`}
          trend="-6%"
        />
        <Stat
          icon={CheckCircle2}
          label="Action completion"
          value={`${data?.actionCompletion || 0}%`}
          trend="+8%"
        />
        <Stat
          icon={Users}
          label="Participants"
          value={String(data?.participants || 0)}
          trend="+4%"
        />
      </section>
      <div className="analytics-grid">
        <section className="panel chart-panel">
          <div className="panel-title">
            <div>
              <h3>Meeting activity</h3>
              <p>Meetings across the past 7 days</p>
            </div>
          </div>
          <div className="bar-chart">
            {weekly.map((v, i) => (
              <div className="bar-wrap" key={i}>
                <div className="bar" style={{ height: `${v * 9}%` }}>
                  <span>{v}</span>
                </div>
                <small>
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}
                </small>
              </div>
            ))}
          </div>
        </section>
        <section className="panel focus-panel">
          <div className="ai-icon">
            <Activity />
          </div>
          <h3>Your collaboration pulse</h3>
          <strong>84</strong>
          <span>Excellent</span>
          <p>
            Your team follows through consistently. Shorter meetings and clearer
            owners are improving momentum.
          </p>
          <div className="progress">
            <i style={{ width: "84%" }} />
          </div>
        </section>
      </div>
    </Page>
  );
}
function Room() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: meeting, refetch } = useQuery({
    queryKey: ["meeting", id],
    queryFn: () => api<Meeting>(`/api/meetings/${id}`),
  });
  const token = useAuth((s) => s.token);
  const user = useAuth((s) => s.user)!;
  const localVideo = useRef<HTMLVideoElement>(null);
  const socketRef = useRef<Socket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [mediaError, setMediaError] = useState("");
  const [roomError, setRoomError] = useState("");
  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(true);
  const [recording, setRecording] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [participants, setParticipants] = useState<
    { socketId: string; user: User }[]
  >([]);
  const [chat, setChat] = useState("");
  const [notes, setNotes] = useState("");
  const [transcript, setTranscript] = useState("");
  const [tab, setTab] = useState<"chat" | "notes" | "ai">("chat");
  const [summary, setSummary] = useState("");
  useEffect(() => {
    if (meeting) {
      setMessages(meeting.messages || []);
      setNotes(meeting.notes || "");
      setSummary(meeting.summary || "");
    }
  }, [meeting]);
  useEffect(() => {
    const socket = io(API || window.location.origin, { auth: { token } });
    socketRef.current = socket;
    socket.emit("room:join", { meetingId: id });
    socket.on("participants", setParticipants);
    socket.on("chat:message", (m: Message) => setMessages((v) => [...v, m]));
    socket.on("room:error", (payload: { message?: string }) =>
      setRoomError(payload.message || "Unable to join the meeting room."),
    );
    socket.on("transcript:line", ({ speaker, text }) => {
      setNotes((value) => `${value}${value ? "\n" : ""}${speaker}: ${text}`);
    });
    socket.on("meeting:updated", () => refetch());
    navigator.mediaDevices
      ?.getUserMedia({ video: true, audio: true })
      .then((stream) => {
        streamRef.current = stream;
        if (localVideo.current) localVideo.current.srcObject = stream;
      })
      .catch(() =>
        setMediaError(
          "Camera access is unavailable. You can still use chat, notes, and AI recap.",
        ),
      );
    return () => {
      socket.disconnect();
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [id, token]);
  const toggle = (kind: "audio" | "video") => {
    const track = streamRef.current?.getTracks().find((t) => t.kind === kind);
    if (track) track.enabled = !track.enabled;
    kind === "audio" ? setMic((v) => !v) : setCamera((v) => !v);
  };
  const share = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
      });
      if (localVideo.current) localVideo.current.srcObject = stream;
      stream.getVideoTracks()[0].onended = () => {
        if (localVideo.current)
          localVideo.current.srcObject = streamRef.current;
      };
    } catch {}
  };
  const toggleRecording = () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    if (!streamRef.current || typeof MediaRecorder === "undefined") {
      setMediaError("Recording requires camera or microphone access.");
      return;
    }
    chunksRef.current = [];
    const recorder = new MediaRecorder(streamRef.current);
    recorderRef.current = recorder;
    recorder.ondataavailable = (event) =>
      event.data.size > 0 && chunksRef.current.push(event.data);
    recorder.onstop = () => {
      const url = URL.createObjectURL(
        new Blob(chunksRef.current, { type: recorder.mimeType }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `${meeting?.title || "intellmeet-recording"}.webm`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    recorder.start();
    setRecording(true);
  };
  const send = () => {
    if (!chat.trim()) return;
    socketRef.current?.emit("chat:send", { meetingId: id, text: chat });
    setChat("");
  };
  const addTranscript = () => {
    if (!transcript.trim()) return;
    socketRef.current?.emit("transcript:add", {
      meetingId: id,
      text: transcript,
    });
    setTranscript("");
  };
  const saveNotes = async () => {
    setRoomError("");
    try {
      await api(`/api/meetings/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ notes }),
      });
    } catch (error) {
      setRoomError((error as Error).message);
      throw error;
    }
  };
  const summarize = async () => {
    await saveNotes();
    const result = await api<{ summary: string }>(
      `/api/meetings/${id}/summarize`,
      { method: "POST" },
    );
    setSummary(result.summary);
    setTab("ai");
  };
  if (!meeting)
    return <div className="room loading">Preparing your room...</div>;
  return (
    <div className="room">
      <header className="room-header">
        <NavLink to="/" className="brand light">
          <Logo /> IntelliMeet
        </NavLink>
        <div>
          <strong>{meeting.title}</strong>
          <span>
            <i /> Live · {participants.length || 1} participants
          </span>
        </div>
        <button className="button danger" onClick={() => navigate("/meetings")}>
          Leave
        </button>
      </header>
      <main className="room-main">
        <section className="stage">
          <div className="video-grid">
            <div className="video-tile local">
              <video ref={localVideo} autoPlay muted playsInline />
              <div className="fallback-avatar">{user.initials}</div>
              <span>{user.name} (You)</span>
              {!mic && <MicOff className="muted-icon" />}
            </div>
            {participants
              .filter((p) => p.user.id !== user.id)
              .slice(0, 3)
              .map((p) => (
                <div className="video-tile remote" key={p.socketId}>
                  <div className="fallback-avatar">{p.user.initials}</div>
                  <span>{p.user.name}</span>
                </div>
              ))}
          </div>
          {(mediaError || roomError) && (
            <div className="media-notice">{mediaError || roomError}</div>
          )}
          <div className="controls">
            <button
              className={!mic ? "off" : ""}
              onClick={() => toggle("audio")}
              title="Microphone"
            >
              {mic ? <Mic /> : <MicOff />}
            </button>
            <button
              className={!camera ? "off" : ""}
              onClick={() => toggle("video")}
              title="Camera"
            >
              {camera ? <Video /> : <VideoOff />}
            </button>
            <button onClick={share} title="Share screen">
              <MonitorUp />
            </button>
            <button
              className={recording ? "recording" : ""}
              onClick={toggleRecording}
              title={
                recording ? "Stop and download recording" : "Record locally"
              }
            >
              {recording ? <Square /> : <Radio />}
            </button>
            <button
              onClick={summarize}
              className="spark-control"
              title="Generate recap"
            >
              <Sparkles />
            </button>
          </div>
        </section>
        <aside className="room-panel">
          <div className="room-tabs">
            <button
              className={tab === "chat" ? "active" : ""}
              onClick={() => setTab("chat")}
            >
              <MessageSquare /> Chat
            </button>
            <button
              className={tab === "notes" ? "active" : ""}
              onClick={() => setTab("notes")}
            >
              <ListTodo /> Notes
            </button>
            <button
              className={tab === "ai" ? "active" : ""}
              onClick={() => setTab("ai")}
            >
              <Bot /> AI
            </button>
          </div>
          {tab === "chat" && (
            <div className="chat-pane">
              <div className="messages">
                {messages.length === 0 && (
                  <div className="empty">
                    <MessageSquare />
                    <strong>Start the conversation</strong>
                    <p>Messages are visible to everyone in the meeting.</p>
                  </div>
                )}
                {messages.map((m) => (
                  <div className="message" key={m.id}>
                    <span className="avatar tiny">
                      {m.sender
                        .split(" ")
                        .map((x) => x[0])
                        .join("")}
                    </span>
                    <div>
                      <strong>
                        {m.sender}
                        <small>
                          {new Date(m.sentAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </small>
                      </strong>
                      <p>{m.text}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="chat-input">
                <input
                  value={chat}
                  onChange={(e) => setChat(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && send()}
                  placeholder="Message everyone..."
                />
                <button onClick={send}>
                  <Send />
                </button>
              </div>
            </div>
          )}
          {tab === "notes" && (
            <div className="notes-pane">
              <div className="pane-title">
                <h3>Shared meeting notes</h3>
                <p>Capture decisions and context together.</p>
              </div>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onBlur={() => void saveNotes().catch(() => undefined)}
                placeholder={
                  "Key decisions\n\n• Add notes here...\n\nOpen questions\n\n• What needs follow-up?"
                }
              />
              <button
                className="button secondary full"
                onClick={() => void saveNotes().catch(() => undefined)}
              >
                Save notes
              </button>
            </div>
          )}
          {tab === "ai" && (
            <div className="ai-pane">
              <div className="ai-icon">
                <WandSparkles />
              </div>
              <h3>Meeting intelligence</h3>
              <div className="transcript-input">
                <input
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addTranscript()}
                  placeholder="Add a transcript highlight..."
                />
                <button
                  onClick={addTranscript}
                  aria-label="Add transcript line"
                >
                  <Plus />
                </button>
              </div>
              {summary ? (
                <>
                  <span className="eyebrow purple">GENERATED RECAP</span>
                  <p className="generated-summary">{summary}</p>
                  <button
                    className="button secondary full"
                    onClick={() => {
                      const url = URL.createObjectURL(
                        new Blob([summary], { type: "text/plain" }),
                      );
                      const link = document.createElement("a");
                      link.href = url;
                      link.download = `${meeting.title}-recap.txt`;
                      link.click();
                      setTimeout(() => URL.revokeObjectURL(url), 1000);
                    }}
                  >
                    <Download /> Export recap
                  </button>
                </>
              ) : (
                <>
                  <p>
                    Generate a concise recap and turn your shared notes into
                    trackable follow-ups.
                  </p>
                  <button className="button primary full" onClick={summarize}>
                    <Sparkles /> Generate recap
                  </button>
                </>
              )}
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}
function SettingsPage() {
  const auth = useAuth();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    const form = event.currentTarget;
    try {
      const result = await api<{ user: User; token: string }>(
        "/api/auth/profile",
        {
          method: "PATCH",
          body: JSON.stringify(Object.fromEntries(new FormData(form))),
        },
      );
      auth.set(result.token, result.user);
      setMessage("Your account settings were saved securely.");
      (form.elements.namedItem("currentPassword") as HTMLInputElement).value =
        "";
      (form.elements.namedItem("newPassword") as HTMLInputElement).value = "";
    } catch (err) {
      setError((err as Error).message);
    }
  };
  return (
    <Page>
      <div className="page-heading">
        <div>
          <span className="eyebrow purple">ACCOUNT & SECURITY</span>
          <h1>Settings</h1>
          <p>Manage your profile, password, and session security.</p>
        </div>
      </div>
      <div className="settings-grid">
        <form className="panel settings-form" onSubmit={submit}>
          <div className="settings-title">
            <div className="avatar">{auth.user?.initials}</div>
            <div>
              <h3>Profile</h3>
              <p>Shown to teammates in meetings and action items.</p>
            </div>
          </div>
          <label>
            Display name
            <input
              name="name"
              defaultValue={auth.user?.name}
              required
              minLength={2}
            />
          </label>
          <label>
            Email
            <input value={auth.user?.email} disabled />
          </label>
          <div className="security-divider">
            <ShieldCheck />
            <div>
              <strong>Change password</strong>
              <p>
                10+ characters with uppercase, lowercase, a number and symbol.
              </p>
            </div>
          </div>
          <label>
            Current password
            <input
              name="currentPassword"
              type="password"
              autoComplete="current-password"
            />
          </label>
          <label>
            New password
            <input
              name="newPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Leave blank to keep it"
            />
          </label>
          {error && <div className="error">{error}</div>}
          {message && <div className="success">{message}</div>}
          <button className="button primary">Save changes</button>
        </form>
        <aside className="panel security-card">
          <ShieldCheck />
          <h3>Security overview</h3>
          {[
            [
              "Short-lived session",
              "Your access token expires automatically after two hours.",
            ],
            [
              "Brute-force protection",
              "Repeated failed sign-ins trigger a temporary lockout.",
            ],
            [
              "Protected collaboration",
              "Host actions and realtime messages are validated by the API.",
            ],
          ].map(([title, body]) => (
            <div className="security-item" key={title}>
              <CheckCircle2 />
              <div>
                <strong>{title}</strong>
                <p>{body}</p>
              </div>
            </div>
          ))}
          <button className="button secondary full" onClick={auth.logout}>
            <LogOut /> Sign out this device
          </button>
        </aside>
      </div>
    </Page>
  );
}
function Page({ children }: { children: React.ReactNode }) {
  return <main className="page">{children}</main>;
}
function App() {
  const token = useAuth((s) => s.token);
  if (!token)
    return (
      <Routes>
        <Route path="*" element={<Login />} />
      </Routes>
    );
  return (
    <Routes>
      <Route path="/room/:id" element={<Room />} />
      <Route
        path="*"
        element={
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/meetings" element={<Meetings />} />
              <Route path="/tasks" element={<Tasks />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </Layout>
        }
      />
    </Routes>
  );
}
export default App;
