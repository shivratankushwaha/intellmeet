const baseUrl = process.env.SMOKE_BASE_URL || "http://127.0.0.1:4000";

async function api(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "content-type": "application/json",
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!response.ok) {
    throw new Error(`${path} ${response.status}: ${JSON.stringify(body)}`);
  }
  return body;
}

async function expectFailure(path, options, expectedStatus) {
  try {
    await api(path, options);
  } catch (error) {
    return String(error.message).includes(` ${expectedStatus}:`);
  }
  return false;
}

const health = await api("/health");
const login = await api("/api/auth/login", {
  method: "POST",
  body: JSON.stringify({ email: "maya@intellmeet.dev", password: "Demo123!" }),
});

const headers = { authorization: `Bearer ${login.token}` };
const notifications = await api("/api/notifications", { headers });
const meetings = await api("/api/meetings?q=design", { headers });
const joined = await api("/api/meetings/DESIGN/join", {
  method: "POST",
  headers,
});
const task = await api("/api/tasks", {
  method: "POST",
  headers,
  body: JSON.stringify({
    title: "Validate security checklist",
    priority: "medium",
    due: "",
    assignee: "",
  }),
});
await api(`/api/tasks/${task.id}`, { method: "DELETE", headers });
const invalidTaskPatchRejected = await expectFailure(
  "/api/tasks/t-1",
  {
    method: "PATCH",
    headers,
    body: JSON.stringify({ status: "invalid" }),
  },
  400,
);
const profile = await api("/api/auth/profile", {
  method: "PATCH",
  headers,
  body: JSON.stringify({ name: "Maya Patel" }),
});
const meeting = await api("/api/meetings", {
  method: "POST",
  headers,
  body: JSON.stringify({
    title: "Smoke test cancellation",
    description: "Created by automated verification.",
    date: new Date(Date.now() + 60 * 60_000).toISOString(),
    duration: 30,
  }),
});
await api(`/api/meetings/${meeting.id}`, {
  method: "DELETE",
  headers,
});
const cancelledJoinRejected = await expectFailure(
  `/api/meetings/${meeting.code}/join`,
  { method: "POST", headers },
  409,
);

let weakPasswordRejected = false;
try {
  await api("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: "Weak User",
      email: `weak-${Date.now()}@example.com`,
      password: "short",
    }),
  });
} catch (error) {
  weakPasswordRejected = String(error.message).includes("400");
}

console.log(
  JSON.stringify(
    {
      health: health.status,
      authenticatedUser: login.user.email,
      notifications: notifications.length,
      searchedMeetings: meetings.length,
      joinedMeetingCode: joined.code,
      createdTask: task.title,
      deleteNoContentHandled: true,
      invalidTaskPatchRejected,
      profileName: profile.user.name,
      cancelledJoinRejected,
      weakPasswordRejected,
    },
    null,
    2,
  ),
);
