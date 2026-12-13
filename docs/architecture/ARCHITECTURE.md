# NEXUS — System Architecture Blueprint

## 1. System Overview & Modular Monolith Philosophy

**NEXUS** is an AI-powered developer command center designed to unify project tracking, GitHub repository activity, technical documentation search (RAG), and AI-assisted developer workflows in a single workspace.

### Why a Modular Monolith?

Rather than splitting the backend into separate network-connected microservices on day one, NEXUS uses a **modular monolith** architecture:

- **One Deployable Backend (`apps/api`)**: All domain modules (`auth`, `projects`, `github`, `ai`, `rag`) live inside a single FastAPI codebase with strict internal boundaries (each module owns its routes, schemas, services, and models).
- **One Shared Database**: PostgreSQL (with the `pgvector` extension) serves as the single source of truth for relational data and vector embeddings, enabling ACID transactions across domains without distributed-transaction complexity.
- **Dedicated Async Worker (`services/worker`)**: Heavy, slow, or retry-prone workloads (document chunking, embedding generation, GitHub syncing) are offloaded to a Celery worker process backed by Redis—keeping API response times fast without turning every domain into a separate service.
- **Easy Future Extraction**: Because modules communicate through well-defined service interfaces rather than ad-hoc cross-table queries, any module (such as `rag` or `ai`) can later be extracted into an independent service if scale ever demands it.

### Monorepo Layout (Target)

| Path | Role | Stack |
| :--- | :--- | :--- |
| `apps/web` | User interface & SSR/App Router | Next.js, TypeScript, React |
| `apps/api` | REST API, auth, validation, domain logic | FastAPI, Python, Pydantic, SQLAlchemy |
| `services/worker` | Asynchronous background job processor | Celery, Python |
| `docs/` | Architecture blueprints & learning notes | Markdown |

---

## 2. High-Level Architecture Diagram

```text
+-------------------------------------------------------------------------+
|                           USER BROWSER                                  |
|                    (React / Next.js Client UI)                          |
+------------------------------------+------------------------------------+
                                     |
                                     | HTTPS (SSR / Client fetch)
                                     v
+-------------------------------------------------------------------------+
|                         apps/web (Next.js)                              |
|        App Router | Server Components | Client Components               |
+------------------------------------+------------------------------------+
                                     |
                                     | HTTP / JSON (REST API + Auth)
                                     v
+-------------------------------------------------------------------------+
|                         apps/api (FastAPI)                              |
|  +---------+  +------------+  +----------+  +--------+  +------------+  |
|  |  auth   |  |  projects  |  |  github  |  |   ai   |  |    rag     |  |
|  +---------+  +------------+  +----------+  +--------+  +------------+  |
|       Pydantic Validation  |  SQLAlchemy ORM  |  HMAC Webhook Verify    |
+-------+-------------------+-----------------------+-----------+---------+
        |                   |                       |           |
        | Enqueue Tasks     | SQL / Vector Queries  | HTTPS     | HTTPS
        v                   v                       v           v
+---------------+   +--------------------+   +------------+  +------------+
|     Redis     |   |    PostgreSQL      |   | GitHub API |  | Gemini API |
| (Broker/Cache)|   |    + pgvector      |   |  (REST &   |  | (LLM &     |
+-------+-------+   +--------------------+   |  Webhooks) |  | Embeddings)|
        |                     ^              +------------+  +------------+
        | Consume Tasks       |                                    ^
        v                     | Write Embeddings & Job Status      |
+-----------------------------+------------------------------------+------+
|                    services/worker (Celery)                             |
|       Document Chunking  |  Embedding Generation  |  Repo Syncs         |
+-------------------------------------------------------------------------+
```

---

## 3. Core Communication Flows

### Flow 1: Synchronous HTTP/JSON Request (e.g., Create a Project or Task)

Used for fast, interactive CRUD operations where the user expects an immediate response.

```text
Browser (apps/web)
  │
  │ 1. POST /api/v1/projects  (JSON payload + Auth cookie/token)
  ▼
FastAPI Router (apps/api)
  │
  │ 2. Pydantic validates request body types & constraints
  │    (returns HTTP 422 automatically if invalid)
  ▼
Domain Service (projects)
  │
  │ 3. Checks user ownership/permissions, executes business logic
  ▼
SQLAlchemy ORM
  │
  │ 4. Executes parameterized INSERT in PostgreSQL
  ▼
PostgreSQL
  │
  │ 5. Commits row and returns generated ID/timestamps
  ▼
FastAPI Response
  │
  │ 6. Serializes Pydantic response schema -> HTTP 201 Created (JSON)
  ▼
Browser (apps/web) updates UI state
```

### Flow 2: Asynchronous Background Job (e.g., Document Upload -> RAG Indexing)

Used for operations that call external AI APIs or process files, which can take seconds and require retries on transient failures.

```text
Browser (apps/web)
  │
  │ 1. Uploads file / document to FastAPI
  ▼
FastAPI (apps/api)
  │
  │ 2. Stores document metadata & status ("pending") in PostgreSQL
  │ 3. Pushes job ID onto Redis task queue
  │ 4. Immediately returns HTTP 202 Accepted to browser
  ▼
Redis Queue
  │
  │ 5. Delivers task message to available Celery worker
  ▼
Celery Worker (services/worker)
  │
  │ 6. Updates status to "processing", splits document into chunks
  │ 7. Sends chunks to Gemini API to generate vector embeddings
  │ 8. Stores text chunks + embedding vectors in PostgreSQL (pgvector)
  │ 9. Updates document status to "indexed" (or "failed" on terminal error)
  ▼
PostgreSQL + pgvector (ready for semantic similarity search)
```

### Flow 3: External GitHub Webhook (Event Ingestion)

Used to receive real-time repository events (pushes, pull requests, issues) from GitHub without polling.

```text
GitHub Platform
  │
  │ 1. Sends POST /api/v1/github/webhooks
  │    Headers: X-GitHub-Event, X-Hub-Signature-256
  ▼
FastAPI Webhook Endpoint (apps/api/github)
  │
  │ 2. Reads raw request body bytes
  │ 3. Computes HMAC-SHA256 using GITHUB_WEBHOOK_SECRET
  │ 4. Constant-time comparison against X-Hub-Signature-256
  │    (rejects with HTTP 401/403 if signature is missing or invalid)
  ▼
Event Persistence & Optional Enqueue
  │
  │ 5. Parses verified event payload with Pydantic
  │ 6. Persists event record to PostgreSQL (idempotency via delivery ID)
  │ 7. Optionally queues Celery task for AI PR summary / indexing
  │ 8. Returns HTTP 200 OK quickly so GitHub does not time out
```

---

## 4. Backend Domain Module Breakdown

Inside `apps/api`, code is organized by business capability rather than dumping all routes and logic into a single file:

| Module | Primary Responsibilities | Key Integrations |
| :--- | :--- | :--- |
| **`auth`** | User registration/login, GitHub OAuth flow, JWT/session issuance, current-user dependencies | GitHub OAuth, PostgreSQL (`users`) |
| **`projects`** | Workspaces, projects, tasks, status transitions, ownership & access checks | PostgreSQL (`projects`, `tasks`) |
| **`github`** | Linked repository metadata, webhook signature verification, event ingestion & sync triggers | GitHub REST API, Webhooks, Celery |
| **`ai`** | Prompt orchestration, structured AI responses (task breakdown, PR summaries), rate/usage tracking | Gemini API, Pydantic output validation |
| **`rag`** | Document ingestion triggers, chunk retrieval, pgvector similarity search, grounded context assembly | PostgreSQL (`pgvector`), Gemini Embeddings, Celery |

**Module Rule**: Modules interact through their public service layer or database foreign keys with clear ownership—`apps/web` never calls module internals directly, and `services/worker` reuses shared domain logic/models cleanly.

---

## 5. Core Security Boundaries

1. **No Secrets in the Client Bundle**
   - Variables like `DATABASE_URL`, `JWT_SECRET_KEY`, `GITHUB_CLIENT_SECRET`, and `GEMINI_API_KEY` stay strictly on the server (`apps/api` and `services/worker`).
   - Next.js only exposes variables intentionally prefixed with `NEXT_PUBLIC_` to browser JavaScript—secrets must never receive that prefix.

2. **Browser Never Queries the Database Directly**
   - `apps/web` client components communicate only with `apps/api` over HTTP/JSON (or Next.js Server Components calling the backend API).
   - PostgreSQL and Redis remain on private/internal network interfaces with no direct exposure to browser traffic.

3. **Least-Privilege OAuth & Signed Webhooks**
   - GitHub OAuth requests only the minimum scopes required for NEXUS features (e.g., user identity and authorized repository metadata).
   - Incoming GitHub webhooks are never trusted by IP or payload alone—every request must pass cryptographic HMAC-SHA256 signature verification against the raw request body.

4. **Validated Inputs & AI Outputs**
   - All incoming HTTP payloads are strictly validated with Pydantic schemas before reaching business logic or SQLAlchemy.
   - Outputs returned from the Gemini API are treated as untrusted external data: parsed, schema-validated with Pydantic, and sanitized before persistence or rendering in the UI.
