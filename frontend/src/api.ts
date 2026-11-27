import type { CareerProfileForm, StoredPlanRecord } from "./types";

let cachedApiUrl: string | null = null;

export async function getApiUrl(): Promise<string> {
  if (cachedApiUrl !== null) {
    return cachedApiUrl;
  }

  try {
    const res = await fetch("/config.json", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { apiUrl?: string };
      if (data.apiUrl && data.apiUrl.trim()) {
        cachedApiUrl = data.apiUrl.trim().replace(/\/+$/, "");
        return cachedApiUrl;
      }
    }
  } catch {
    // Fall back to Vite env when running locally without config.json
  }

  const envUrl = (import.meta.env.VITE_API_URL as string | undefined) ?? "";
  cachedApiUrl = envUrl.trim().replace(/\/+$/, "");
  return cachedApiUrl;
}

export async function generatePlan(form: CareerProfileForm): Promise<StoredPlanRecord> {
  const apiUrl = await getApiUrl();
  if (!apiUrl) {
    throw new Error("API URL is not configured in config.json.");
  }

  const res = await fetch(`${apiUrl}/plan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: form.userId.trim(),
      profile: {
        name: form.name.trim() || undefined,
        previousRole: form.previousRole.trim(),
        breakLength: form.breakLength.trim(),
        breakReason: form.breakReason.trim(),
        skills: form.skills
          .split(/[,;\n]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        targetRole: form.targetRole.trim(),
        weeklyHours: Number(form.weeklyHours),
        location: form.location.trim(),
      },
    }),
  });

  const payload = (await res.json()) as StoredPlanRecord & { error?: string; details?: string };
  if (!res.ok) {
    throw new Error(payload.error || payload.details || `Request failed (${res.status})`);
  }

  return payload;
}

export async function listPlans(userId: string): Promise<StoredPlanRecord[]> {
  const apiUrl = await getApiUrl();
  if (!apiUrl) {
    throw new Error("API URL is not configured in config.json.");
  }

  const res = await fetch(`${apiUrl}/plans/${encodeURIComponent(userId.trim())}`);
  const payload = (await res.json()) as { plans?: StoredPlanRecord[]; error?: string };
  if (!res.ok) {
    throw new Error(payload.error || `Failed to load plans (${res.status})`);
  }

  return payload.plans ?? [];
}
