export interface CareerProfileForm {
  userId: string;
  name: string;
  previousRole: string;
  breakLength: string;
  breakReason: string;
  skills: string;
  targetRole: string;
  weeklyHours: number;
  location: string;
}

export interface SkillsGapAnalysis {
  existing: string[];
  transferable: Array<{
    skill: string;
    relevance: string;
  }>;
  missing: Array<{
    skill: string;
    priority: "high" | "medium" | "low";
    howToBridge: string;
  }>;
}

export interface RoadmapWeek {
  week: number;
  phase: string;
  milestone: string;
  actions: string[];
  estimatedHours: number;
}

export interface CareerReturnPlan {
  skillsGap: SkillsGapAnalysis;
  roadmap: RoadmapWeek[];
  reframedResumeSummary: string;
  interviewTalkingPoints: Array<{
    angle: string;
    talkingPoint: string;
  }>;
  confidenceActions: Array<{
    action: string;
    whyItHelps: string;
  }>;
}

export interface StoredPlanRecord {
  userId: string;
  planId: string;
  createdAt: string;
  profile: Omit<CareerProfileForm, "userId" | "skills"> & { skills: string[] };
  plan: CareerReturnPlan;
  modelId: string;
}
