# Frontend & Web Fundamentals — Learning Reference

This guide covers the core web, TypeScript, React, and Next.js concepts you will use while building `apps/web` for NEXUS.

---

## 1. The HTTP Request–Response Lifecycle

Every time a browser loads data or saves a change, it sends an **HTTP Request** to a server (such as our FastAPI backend) and receives an **HTTP Response**.

```text
[ Browser (apps/web) ]  ──── HTTP Request ────▶  [ FastAPI Server (apps/api) ]
   Method + URL                                     Validates & processes
   Headers + JSON Body                              Queries PostgreSQL
                        ◀─── HTTP Response ────
   Status Code (e.g. 200)
   Headers + JSON Body
```

### Common HTTP Methods

| Method | Purpose | Example in NEXUS | Has Request Body? |
| :--- | :--- | :--- | :--- |
| **`GET`** | Read / fetch data without changing anything | `GET /api/v1/projects` (list projects) | No |
| **`POST`** | Create a new resource or trigger an action | `POST /api/v1/projects` (create a project) | Yes (JSON) |
| **`PATCH`** | Partially update an existing resource | `PATCH /api/v1/tasks/42` (mark task done) | Yes (JSON) |
| **`DELETE`** | Remove an existing resource | `DELETE /api/v1/tasks/42` (delete a task) | Usually No |

### Headers & JSON Body

- **Headers** carry metadata about the request or response:
  - `Content-Type: application/json` tells the server the body is JSON text.
  - `Authorization: Bearer <token>` carries your authentication token so the server knows who you are.
- **JSON Body** carries the structured data payload (for `POST`/`PATCH` requests and most API responses), for example:

```json
{
  "title": "Set up PostgreSQL schema",
  "status": "in_progress"
}
```

### Essential HTTP Status Codes

| Code | Meaning | When You See It |
| :--- | :--- | :--- |
| **`200 OK`** | Request succeeded | `GET` fetched data, or `PATCH`/`DELETE` succeeded |
| **`201 Created`** | New resource created | `POST` created a new project or task |
| **`400 Bad Request`** | Malformed request | Invalid JSON syntax or missing required parameter |
| **`401 Unauthorized`** | Not authenticated | Missing, expired, or invalid login token |
| **`403 Forbidden`** | Authenticated, but not allowed | You are logged in, but trying to edit someone else's project |
| **`404 Not Found`** | Resource does not exist | Requesting `/api/v1/projects/9999` when ID `9999` is missing |
| **`422 Unprocessable Entity`** | Validation error | FastAPI/Pydantic rejected invalid field types or values |
| **`500 Internal Server Error`** | Unhandled backend crash | Bug on the server (never leak raw stack traces to users) |

---

## 2. TypeScript Interfaces vs. Plain JavaScript Objects

In **plain JavaScript**, objects have no enforced shape at write-time. If you mistype `project.titel` instead of `project.title`, JavaScript silently gives `undefined` and breaks later at runtime.

In **TypeScript**, an `interface` defines a strict contract for what fields an object must have and what types they hold. TypeScript checks this **before** the code even runs.

### Plain JavaScript (No Safety Net)

```js
// JavaScript lets you pass anything or misspell properties silently
const task = {
  id: 1,
  titel: "Fix bug", // Typo goes unnoticed until runtime!
  done: "yes",      // String instead of boolean!
};
```

### TypeScript Interfaces for NEXUS

```ts
export type TaskStatus = "todo" | "in_progress" | "done";

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description?: string; // Optional property (string or undefined)
  status: TaskStatus;   // Restricted to exact allowed values
  createdAt: string;    // ISO timestamp string from API JSON
}

export interface Project {
  id: string;
  name: string;
  repoUrl: string | null; // Explicit null when no repo is linked yet
  tasks: Task[];
}
```

**Why this matters in NEXUS**: When FastAPI returns JSON matching our Pydantic schemas, TypeScript interfaces keep the frontend aligned with the backend contract and give instant editor autocomplete and compile-time error catching.

---

## 3. React Core Mental Model

React builds interfaces from reusable functions called **components**. The fundamental formula to remember is:

$$\text{UI} = \text{Component}(\text{props}, \text{state})$$

Given the same `props` and `state`, a component should always render the same UI. Instead of manually finding DOM elements and mutating them (`document.getElementById(...)`), you update state and let React re-render the affected UI.

### Unidirectional Data Flow

Data in React flows **downward** from parent components to child components via `props`. When a child needs to trigger a change (like clicking a "Complete" button), the parent passes a callback function down as a prop, and the child calls it to notify the parent.

```text
ParentComponent (owns `tasks` state)
   │
   ├── props: task={item}, onToggle={handleToggle}  (Data flows DOWN)
   ▼
TaskCard (displays task)
   │
   └── user clicks checkbox -> calls onToggle(item.id)  (Events flow UP)
```

### `props` vs. `useState`: When to Use Which?

| Concept | Owned By | Mutable by Component? | Use It When... |
| :--- | :--- | :--- | :--- |
| **`props`** | The parent component | **No** (read-only) | Passing data or event callbacks into a child component (e.g., `<ProjectCard project={p} />`) |
| **`useState`** | The component itself | **Yes** (via setter) | Tracking values that change over time from user interaction (e.g., form input text, modal open/closed, selected filter tab) |

```tsx
"use client";

import { useState } from "react";

interface SearchBarProps {
  placeholder: string;            // Passed in from parent (read-only)
  onSearch: (query: string) => void;
}

export function SearchBar({ placeholder, onSearch }: SearchBarProps) {
  const [query, setQuery] = useState(""); // Owned locally by SearchBar

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(query);
      }}
    >
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
      />
      <button type="submit">Search</button>
    </form>
  );
}
```

---

## 4. Next.js App Router Fundamentals

Next.js extends React with routing, server rendering, and clear boundaries between server and browser code.

### File-Based Routing (`app/` Directory)

Folders inside `apps/web/src/app/` map directly to URL paths:

| File Path | URL Route | Purpose |
| :--- | :--- | :--- |
| `app/page.tsx` | `/` | Home / landing page |
| `app/dashboard/page.tsx` | `/dashboard` | Main command center dashboard |
| `app/projects/[id]/page.tsx` | `/projects/123` | Dynamic route for a specific project (`id = "123"`) |
| `app/layout.tsx` | All child routes | Shared shell (navigation bar, fonts, sidebar) |

### Server Components (Default) vs. Client Components (`"use client"`)

In the Next.js App Router, **every component is a Server Component by default**.

| Feature | Server Component (Default) | Client Component (`"use client"` at top of file) |
| :--- | :--- | :--- |
| **Where it runs** | On the Next.js server only | Pre-rendered on server, then hydrated & interactive in the browser |
| **Can use `useState`, `useEffect`, `onClick`?** | **No** | **Yes** |
| **Adds to browser JavaScript bundle?** | **No** (lighter, faster page loads) | **Yes** |
| **Safe for internal server-only fetches?** | **Yes** | **No** (browser code is public to users) |
| **Best used for** | Page layouts, fetching initial data, static UI | Forms, modals, search inputs, interactive buttons |

**Rule of thumb for NEXUS**: Keep pages and data-fetching shells as **Server Components**, and push `"use client"` down to the smallest interactive leaf components (like a task toggle button or chat input box).

---

## 5. Check Your Understanding

Try answering these without scrolling back up:

1. **HTTP Status Codes**: Your frontend sends a `POST /api/v1/projects` request with a missing required `name` field, and FastAPI rejects it during Pydantic validation. Which HTTP status code should you expect back—`401`, `404`, or `422`—and why?
2. **`props` vs. `useState`**: Imagine building a `<ProjectList />` component that renders multiple `<ProjectCard />` items, plus a text filter input at the top. Which data belongs in `useState`, and what should be passed as `props`?
3. **Server vs. Client Components**: You are building `/projects/[id]` in Next.js App Router. The page displays project details fetched from the backend and includes an interactive "Add Task" modal button. Why shouldn't you put `"use client"` at the top of the entire `page.tsx` if only the modal needs interactivity?
