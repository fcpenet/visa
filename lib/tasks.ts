// Generates the correct task list for a user based on their profile

import { and, eq } from "drizzle-orm";
import { db } from "./db";
import { taskTemplates, tasks } from "./db/schema";
import type { TaskTemplate, UserSettings } from "./db/schema";

export type UserTask = TaskTemplate & {
  completed: boolean;
  completedAt: Date | null;
  notes: string | null;
};

export type PhaseGroup = {
  phaseId: string;
  phaseLabel: string;
  tasks: UserTask[];
  completedCount: number;
  totalCount: number;
  progress: number;
  status: "PENDING" | "ACTIVE" | "COMPLETE";
};

export async function getUserTasks(
  userId: string,
  settings: UserSettings
): Promise<UserTask[]> {
  // 1. Get all templates for this user's journey
  const templates = await db
    .select()
    .from(taskTemplates)
    .where(
      and(
        eq(taskTemplates.originCountry, settings.originCountry),
        eq(taskTemplates.destinationCountry, settings.destinationCountry),
        eq(taskTemplates.visaType, settings.visaType),
        eq(taskTemplates.isActive, true)
      )
    );

  // 2. Filter based on user profile
  const filteredTemplates = templates.filter((template) => {
    if (template.requiresPartner && settings.applicantType === "single") return false;
    if (template.requiresPets && !settings.hasPets) return false;
    if (template.requiresContractor && !settings.isContractor) return false;
    return true;
  });

  // 3. Get user's completion records
  const completions = await db
    .select()
    .from(tasks)
    .where(eq(tasks.userId, userId));

  const completionMap = new Map(completions.map((t) => [t.taskKey, t]));

  // 4. Merge templates with completion status
  return filteredTemplates
    .map((template) => ({
      ...template,
      completed: completionMap.get(template.taskKey)?.completed ?? false,
      completedAt: completionMap.get(template.taskKey)?.completedAt ?? null,
      notes: completionMap.get(template.taskKey)?.notes ?? null,
    }))
    .sort((a, b) =>
      a.phaseId === b.phaseId
        ? a.sortOrder - b.sortOrder
        : a.phaseId.localeCompare(b.phaseId)
    );
}

export function groupTasksByPhase(userTasks: UserTask[]): PhaseGroup[] {
  const phases = new Map<string, PhaseGroup>();

  for (const task of userTasks) {
    if (!phases.has(task.phaseId)) {
      phases.set(task.phaseId, {
        phaseId: task.phaseId,
        phaseLabel: task.phaseLabel,
        tasks: [],
        completedCount: 0,
        totalCount: 0,
        progress: 0,
        status: "PENDING",
      });
    }

    const phase = phases.get(task.phaseId)!;
    phase.tasks.push(task);
    phase.totalCount++;
    if (task.completed) phase.completedCount++;
    phase.progress = Math.round((phase.completedCount / phase.totalCount) * 100);
    phase.status =
      phase.completedCount === 0
        ? "PENDING"
        : phase.completedCount === phase.totalCount
          ? "COMPLETE"
          : "ACTIVE";
  }

  for (const phase of Array.from(phases.values())) {
    phase.tasks.sort((a, b) => a.sortOrder - b.sortOrder);
  }

  return Array.from(phases.values()).sort((a, b) =>
    a.phaseId.localeCompare(b.phaseId)
  );
}

/** First phase that isn't fully complete — what the dashboard calls "current". */
export function currentPhase(phases: PhaseGroup[]): PhaseGroup | null {
  return phases.find((p) => p.status !== "COMPLETE") ?? phases[phases.length - 1] ?? null;
}

export function taskStats(userTasks: UserTask[]) {
  const total = userTasks.length;
  const completed = userTasks.filter((t) => t.completed).length;
  const criticalPending = userTasks.filter((t) => t.isCritical && !t.completed);

  return {
    total,
    completed,
    remaining: total - completed,
    progress: total === 0 ? 0 : Math.round((completed / total) * 100),
    criticalPending,
  };
}
