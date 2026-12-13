export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: string;
  projectId: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  repoName?: string;
  status: "active" | "archived";
  updatedAt: string;
}

export type ActivityType = "commit" | "task" | "pr" | "doc";

export interface ActivityItem {
  id: string;
  type: ActivityType;
  message: string;
  timestamp: string;
  projectName: string;
}
