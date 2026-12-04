export type ScreeningReminderStatus =
  | "not_required"
  | "no_contact"
  | "scheduled"
  | "disabled"
  | "failed";

/**
 * Attempt a notification only after the screening completion is saved.
 * A reminder failure must not make the client retry a recorded completion.
 */
export async function getScreeningReminderStatus(
  shouldSchedule: boolean,
  schedule: () => Promise<string | null>,
): Promise<ScreeningReminderStatus> {
  if (!shouldSchedule) return "not_required";
  try {
    const jobId = await schedule();
    if (jobId === null) return "no_contact";
    if (jobId === "disabled") return "disabled";
    return jobId ? "scheduled" : "failed";
  } catch {
    return "failed";
  }
}
