const PLACEHOLDER_SECTIONS = [
  {
    title: "Active Projects",
    description:
      "Track repositories, milestones, and active engineering tasks from one workspace.",
    status: "Mock data & metrics scheduled for Day 5",
  },
  {
    title: "Recent Activity",
    description:
      "Unified timeline of commits, pull requests, task updates, and indexed docs.",
    status: "Activity feed scheduled for Day 5",
  },
  {
    title: "GitHub Sync",
    description:
      "Repository health, open pull requests, and incoming webhook event stream.",
    status: "API integration scheduled for upcoming sprint",
  },
  {
    title: "AI & Knowledge Base",
    description:
      "Ask questions grounded in your architecture notes and technical docs via RAG.",
    status: "RAG & Gemini pipeline scheduled for upcoming sprint",
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-100">
          Overview
        </h2>
        <p className="text-sm text-slate-400">
          Welcome to the NEXUS Command Center shell. Core workspace panels will
          be populated with live mock data and metrics next.
        </p>
      </section>

      <section
        aria-label="Workspace overview sections"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {PLACEHOLDER_SECTIONS.map((section) => (
          <div
            key={section.title}
            className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-slate-900/60 p-5"
          >
            <div className="space-y-2">
              <h3 className="text-base font-medium text-slate-100">
                {section.title}
              </h3>
              <p className="text-sm leading-relaxed text-slate-400">
                {section.description}
              </p>
            </div>
            <div className="mt-4 border-t border-slate-800/80 pt-3">
              <span className="text-xs font-medium text-slate-500">
                {section.status}
              </span>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
