import { useEffect, useMemo, useState } from "react";
import { generatePlan, listPlans } from "./api";
import type { CareerProfileForm, StoredPlanRecord } from "./types";

const PROFILE_STORAGE_KEY = "herpath_profile_v2";
const CHECKED_ACTIONS_KEY = "herpath_confidence_checks_v2";

const DEFAULT_FORM: CareerProfileForm = {
  userId: "",
  name: "",
  previousRole: "",
  breakLength: "",
  breakReason: "",
  skills: "",
  targetRole: "",
  weeklyHours: 8,
  location: "",
};

const DEMO_FORM: CareerProfileForm = {
  userId: "ananya.rao@herpath.demo",
  name: "Ananya",
  previousRole: "Senior Product Analyst",
  breakLength: "3 years",
  breakReason: "Caregiving and family relocation",
  skills: "SQL, Excel, stakeholder communication, A/B testing, Tableau, agile sprint planning",
  targetRole: "Product Manager",
  weeklyHours: 10,
  location: "Austin, TX (Hybrid or Remote)",
};

const SAMPLE_PREVIEW_PLAN: StoredPlanRecord = {
  userId: "ananya.rao@herpath.demo",
  planId: "sample-preview",
  createdAt: new Date().toISOString(),
  modelId: "amazon.nova-lite-v1:0 (local UI preview)",
  profile: {
    name: "Ananya",
    previousRole: "Senior Product Analyst",
    breakLength: "3 years",
    breakReason: "Caregiving and family relocation",
    skills: ["SQL", "Excel", "Stakeholder communication", "A/B testing", "Tableau", "Agile sprint planning"],
    targetRole: "Product Manager",
    weeklyHours: 10,
    location: "Austin, TX (Hybrid or Remote)",
  },
  plan: {
    skillsGap: {
      existing: ["SQL & Experimentation", "A/B Testing", "Stakeholder Communication", "Agile Sprint Planning"],
      transferable: [
        {
          skill: "Data-Backed Decision Making",
          relevance: "Translates directly into product prioritization, KPI definition, and roadmap trade-offs.",
        },
        {
          skill: "Household & Relocation Logistics",
          relevance: "Reinforces cross-functional coordination, budgeting, and calm execution under ambiguity.",
        },
      ],
      missing: [
        {
          skill: "Product Discovery & PRDs",
          priority: "high",
          howToBridge: "Draft two 1-page PRDs for mock features using modern user-interview synthesis.",
        },
        {
          skill: "AI-Assisted PM Workflows",
          priority: "medium",
          howToBridge: "Practice rapid prototyping and competitive teardowns using modern AI product tools.",
        },
      ],
    },
    roadmap: [
      {
        week: 1,
        phase: "Foundation",
        milestone: "Define PM target niche & refresh core metrics vocabulary",
        actions: [
          "Audit 8 Austin/remote PM job postings for recurring skills.",
          "Draft your updated LinkedIn headline and reframed summary.",
        ],
        estimatedHours: 10,
      },
      {
        week: 2,
        phase: "Foundation",
        milestone: "Build a concise break narrative & reconnect with 3 peers",
        actions: [
          "Rehearse your 3 break talking points aloud twice.",
          "Send warm catch-up notes to 3 former product or engineering colleagues.",
        ],
        estimatedHours: 10,
      },
      {
        week: 3,
        phase: "Upskilling",
        milestone: "Complete product discovery & PRD writing sprint",
        actions: [
          "Write a 1-page PRD from a real analytics case you owned previously.",
          "Get peer feedback from one practicing PM.",
        ],
        estimatedHours: 10,
      },
      {
        week: 4,
        phase: "Upskilling",
        milestone: "Refresh experimentation & North Star metric framing",
        actions: [
          "Map 3 past A/B tests into PM outcome case studies.",
          "Review modern AI product evaluation metrics.",
        ],
        estimatedHours: 10,
      },
      {
        week: 5,
        phase: "Portfolio & Brand",
        milestone: "Publish 1 teardown or case study",
        actions: [
          "Publish a short product teardown showing problem, metrics, and trade-offs.",
          "Update resume bullets with measurable outcomes.",
        ],
        estimatedHours: 10,
      },
      {
        week: 6,
        phase: "Portfolio & Brand",
        milestone: "Finalize resume + returnship target list",
        actions: [
          "Shortlist 10 companies with returnship or mid-level PM openings.",
          "Run ATS keyword check against target PM descriptions.",
        ],
        estimatedHours: 10,
      },
      {
        week: 7,
        phase: "Portfolio & Brand",
        milestone: "Complete 2 informational coffee chats",
        actions: [
          "Ask hiring managers or PMs about current team challenges.",
          "Refine portfolio pitch based on feedback.",
        ],
        estimatedHours: 10,
      },
      {
        week: 8,
        phase: "Portfolio & Brand",
        milestone: "Run first full mock product-sense interview",
        actions: [
          "Practice a 35-minute product sense prompt with a timer.",
          "Log top 2 areas to sharpen.",
        ],
        estimatedHours: 10,
      },
      {
        week: 9,
        phase: "Outreach & Interviews",
        milestone: "Submit 5 tailored applications with warm referrals",
        actions: [
          "Pair each application with a thoughtful LinkedIn message.",
          "Track outreach cadence in a simple tracker.",
        ],
        estimatedHours: 10,
      },
      {
        week: 10,
        phase: "Outreach & Interviews",
        milestone: "Deepen analytical & execution interview prep",
        actions: [
          "Walk through 3 metric-diagnosis scenarios aloud.",
          "Polish STAR stories from prior Senior Analyst impact.",
        ],
        estimatedHours: 10,
      },
      {
        week: 11,
        phase: "Outreach & Interviews",
        milestone: "Complete active recruiter screens & iterate",
        actions: [
          "Debrief every screen within 24 hours.",
          "Send concise follow-up notes highlighting role alignment.",
        ],
        estimatedHours: 10,
      },
      {
        week: 12,
        phase: "Outreach & Interviews",
        milestone: "Prepare final-round panels & compensation framing",
        actions: [
          "Research Austin/remote PM salary bands on Levels.fyi.",
          "Rehearse your 30-60-90 day onboarding plan.",
        ],
        estimatedHours: 10,
      },
    ],
    reframedResumeSummary:
      "Data-driven product and analytics leader with a strong foundation in SQL, experimentation, and cross-functional agile delivery as a Senior Product Analyst. Following a purposeful family and relocation sabbatical, brings sharpened prioritization, stakeholder alignment, and renewed focus to drive measurable customer outcomes as a Product Manager.",
    interviewTalkingPoints: [
      {
        angle: "Narrative Ownership",
        talkingPoint:
          "I took an intentional 3-year break for family caregiving and our relocation to Austin. That chapter gave me space to reset, manage complex multi-stakeholder logistics, and return with full focus for a Product Manager role.",
      },
      {
        angle: "Relevance & Currency",
        talkingPoint:
          "Throughout my break I stayed sharp on product metrics, modern AI workflows, and experimentation, building directly on my background leading A/B testing and sprint analytics.",
      },
      {
        angle: "Value Today",
        talkingPoint:
          "Because I come from Senior Product Analytics, I ramp quickly on product telemetry, define clear success metrics from day one, and bridge engineering and business teams effortlessly.",
      },
    ],
    confidenceActions: [
      {
        action: "Write down 5 measurable wins from your Senior Product Analyst years.",
        whyItHelps: "Grounds your self-story in concrete evidence before updating your resume.",
      },
      {
        action: "Say your 45-second career-break summary aloud three times.",
        whyItHelps: "Builds calm muscle memory so the topic feels natural in recruiter screens.",
      },
      {
        action: "Message one trusted former colleague for a 15-minute catch-up.",
        whyItHelps: "Reminds you how your work is remembered and rebuilds professional momentum.",
      },
      {
        action: "Apply to one returnship or stretch PM role before feeling 100% ready.",
        whyItHelps: "Breaks perfectionism early and turns job search into an iterative experiment.",
      },
    ],
  },
};

export function App() {
  const [form, setForm] = useState<CareerProfileForm>(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_FORM, ...(JSON.parse(saved) as Partial<CareerProfileForm>) };
      }
    } catch {
      // Ignore invalid localStorage state
    }
    return DEFAULT_FORM;
  });

  const [plans, setPlans] = useState<StoredPlanRecord[]>([]);
  const [activePlan, setActivePlan] = useState<StoredPlanRecord | null>(null);
  const [loadingGenerate, setLoadingGenerate] = useState(false);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [phaseFilter, setPhaseFilter] = useState<string>("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(CHECKED_ACTIONS_KEY);
      return saved ? (JSON.parse(saved) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (form.userId.trim()) {
      void handleLoadPlans(form.userId, true);
    }
    // Load initial saved profile's plans once on mount if userId exists
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateField<K extends keyof CareerProfileForm>(key: K, value: CareerProfileForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleSaveProfile() {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(form));
    setStatusMessage("Profile saved on this device.");
    setError(null);
  }

  function handleFillDemo() {
    setForm(DEMO_FORM);
    setError(null);
    setStatusMessage("Loaded sample returning-professional profile.");
  }

  async function handleLoadPlans(userIdOverride?: string, silent = false) {
    const uid = (userIdOverride ?? form.userId).trim();
    if (!uid) {
      if (!silent) setError("Enter your Profile ID / Email first to load past plans.");
      return;
    }

    setLoadingPlans(true);
    if (!silent) {
      setError(null);
      setStatusMessage(null);
    }

    try {
      const items = await listPlans(uid);
      setPlans(items);
      if (items.length > 0 && !activePlan) {
        setActivePlan(items[0]);
      }
      if (!silent) {
        setStatusMessage(
          items.length > 0
            ? `Loaded ${items.length} saved ${items.length === 1 ? "plan" : "plans"} for ${uid}.`
            : `No saved plans found yet for ${uid}.`
        );
      }
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : "Could not load past plans.");
      }
    } finally {
      setLoadingPlans(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    setLoadingGenerate(true);
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(form));

    try {
      const created = await generatePlan(form);
      setActivePlan(created);
      setPhaseFilter("All");
      setPlans((prev) => [created, ...prev.filter((p) => p.planId !== created.planId)]);
      setStatusMessage("Your personalized 12-week re-entry roadmap is ready and saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate your career plan.");
    } finally {
      setLoadingGenerate(false);
    }
  }

  async function copyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  function toggleConfidenceCheck(planId: string, idx: number) {
    const key = `${planId}:${idx}`;
    setCheckedMap((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem(CHECKED_ACTIONS_KEY, JSON.stringify(next));
      return next;
    });
  }

  const phases = useMemo(() => {
    if (!activePlan) return ["All"];
    const unique = Array.from(new Set(activePlan.plan.roadmap.map((w) => w.phase)));
    return ["All", ...unique];
  }, [activePlan]);

  const filteredWeeks = useMemo(() => {
    if (!activePlan) return [];
    if (phaseFilter === "All") return activePlan.plan.roadmap;
    return activePlan.plan.roadmap.filter((w) => w.phase === phaseFilter);
  }, [activePlan, phaseFilter]);

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <span className="eyebrow">HerPath 2.0 • Career Return Navigator</span>
          <h1>Your next chapter starts with a clear, kind plan.</h1>
          <p className="hero-subtitle">
            Turn your prior experience and career-break strengths into a practical 12-week re-entry
            roadmap, skills-gap map, reframed resume narrative, and interview talking points.
          </p>
        </div>
        <div className="hero-actions">
          <button type="button" className="btn btn-secondary" onClick={handleFillDemo}>
            Try Sample Profile
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleSaveProfile}>
            Save Profile Locally
          </button>
        </div>
      </header>

      <main className="layout-grid">
        <aside className="sidebar-stack">
          <section className="card">
            <div className="section-header">
              <h2>Your Return Profile</h2>
            </div>

            {error && <div className="notice notice-error">{error}</div>}
            {statusMessage && <div className="notice notice-info">{statusMessage}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="field full">
                  <label htmlFor="userId">Profile ID or Email (for saving plans)</label>
                  <input
                    id="userId"
                    type="text"
                    required
                    placeholder="e.g. priya.sharma@email.com"
                    value={form.userId}
                    onChange={(e) => updateField("userId", e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="name">First Name (optional)</label>
                  <input
                    id="name"
                    type="text"
                    placeholder="e.g. Priya"
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="weeklyHours">Weekly Hours</label>
                  <input
                    id="weeklyHours"
                    type="number"
                    min={1}
                    max={80}
                    required
                    value={form.weeklyHours}
                    onChange={(e) => updateField("weeklyHours", Number(e.target.value))}
                  />
                </div>

                <div className="field full">
                  <label htmlFor="previousRole">Previous Role</label>
                  <input
                    id="previousRole"
                    type="text"
                    required
                    placeholder="e.g. Marketing Operations Manager"
                    value={form.previousRole}
                    onChange={(e) => updateField("previousRole", e.target.value)}
                  />
                </div>

                <div className="field full">
                  <label htmlFor="breakLength">Break Length</label>
                  <input
                    id="breakLength"
                    type="text"
                    required
                    placeholder="e.g. 2.5 years"
                    value={form.breakLength}
                    onChange={(e) => updateField("breakLength", e.target.value)}
                  />
                </div>

                <div className="field full">
                  <label htmlFor="breakReason">Break Reason</label>
                  <input
                    id="breakReason"
                    type="text"
                    required
                    list="break-reasons"
                    placeholder="e.g. Parenting, caregiving, relocation"
                    value={form.breakReason}
                    onChange={(e) => updateField("breakReason", e.target.value)}
                  />
                  <datalist id="break-reasons">
                    <option value="Parenting and family care" />
                    <option value="Elder caregiving" />
                    <option value="Health and recovery" />
                    <option value="Relocation" />
                    <option value="Personal sabbatical / study" />
                  </datalist>
                </div>

                <div className="field full">
                  <label htmlFor="targetRole">Target Role</label>
                  <input
                    id="targetRole"
                    type="text"
                    required
                    placeholder="e.g. Lifecycle Marketing Lead"
                    value={form.targetRole}
                    onChange={(e) => updateField("targetRole", e.target.value)}
                  />
                </div>

                <div className="field full">
                  <label htmlFor="location">Location & Work Preference</label>
                  <input
                    id="location"
                    type="text"
                    required
                    placeholder="e.g. Chicago, IL (Hybrid / Remote)"
                    value={form.location}
                    onChange={(e) => updateField("location", e.target.value)}
                  />
                </div>

                <div className="field full">
                  <label htmlFor="skills">Current Skills (comma-separated)</label>
                  <textarea
                    id="skills"
                    rows={3}
                    required
                    placeholder="e.g. HubSpot, SQL, campaign analytics, cross-functional leadership"
                    value={form.skills}
                    onChange={(e) => updateField("skills", e.target.value)}
                  />
                </div>
              </div>

              <div className="btn-row">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loadingGenerate}
                  style={{ flex: 1 }}
                >
                  {loadingGenerate ? "Crafting Your Plan..." : "Build My 12-Week Plan"}
                </button>
              </div>
            </form>
          </section>

          <section className="card">
            <div className="section-header">
              <h2>Saved Plans</h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={loadingPlans}
                onClick={() => void handleLoadPlans()}
              >
                {loadingPlans ? "Loading..." : "Refresh"}
              </button>
            </div>

            {plans.length === 0 ? (
              <p style={{ margin: 0, color: "var(--muted)", fontSize: "0.88rem" }}>
                Enter your Profile ID above and generate a plan or click Refresh to revisit saved
                roadmaps.
              </p>
            ) : (
              <div className="history-list">
                {plans.map((item) => (
                  <button
                    key={item.planId}
                    type="button"
                    className={`history-item ${activePlan?.planId === item.planId ? "active" : ""}`}
                    onClick={() => {
                      setActivePlan(item);
                      setPhaseFilter("All");
                    }}
                  >
                    <div className="history-title">
                      {item.profile.previousRole} → {item.profile.targetRole}
                    </div>
                    <div className="history-meta">
                      {new Date(item.createdAt).toLocaleDateString()} • {item.profile.weeklyHours}{" "}
                      hrs/wk • {item.profile.location}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </aside>

        <section className="results-stack">
          {!activePlan ? (
            <>
              <div className="card empty-state">
                <h2>Ready when you are.</h2>
                <p>
                  Fill in your background on the left—or click <strong>Try Sample Profile</strong>—to
                  generate a realistic 12-week return plan powered by Amazon Bedrock Nova Lite.
                </p>
                <div className="btn-row" style={{ justifyContent: "center" }}>
                  <button type="button" className="btn btn-primary" onClick={handleFillDemo}>
                    Load Sample Profile
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setForm(DEMO_FORM);
                      setActivePlan(SAMPLE_PREVIEW_PLAN);
                      setPhaseFilter("All");
                      setStatusMessage("Showing local UI sample output (connect AWS API for live Bedrock generation).");
                    }}
                  >
                    Preview Sample Output
                  </button>
                </div>
              </div>

              <div className="card">
                <div className="section-header">
                  <h2>What Your Return Plan Includes</h2>
                </div>
                <div className="preview-grid">
                  <div className="preview-tile">
                    <span className="tag tag-sage">1. Skills-Gap Map</span>
                    <p>Maps existing strengths, transferable break skills, and priority gaps to bridge.</p>
                  </div>
                  <div className="preview-tile">
                    <span className="tag tag-terracotta">2. 12-Week Roadmap</span>
                    <p>Weekly milestones and concrete tasks calibrated to your available hours.</p>
                  </div>
                  <div className="preview-tile">
                    <span className="tag tag-amber">3. Resume &amp; Interview Prep</span>
                    <p>Reframed executive summary plus 3 confident break talking points.</p>
                  </div>
                  <div className="preview-tile">
                    <span className="tag tag-sage">4. Confidence Checklist</span>
                    <p>Low-friction momentum actions saved with your profile history.</p>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="plan-banner">
                <div>
                  <h2>
                    {activePlan.profile.name ? `${activePlan.profile.name}'s ` : ""}Re-Entry
                    Blueprint: {activePlan.profile.targetRole}
                  </h2>
                  <p>
                    Transitioning from {activePlan.profile.previousRole} after{" "}
                    {activePlan.profile.breakLength} ({activePlan.profile.breakReason}) •{" "}
                    {activePlan.profile.weeklyHours} hrs/week • {activePlan.profile.location}
                  </p>
                </div>
                <span className="tag tag-terracotta">
                  Saved {new Date(activePlan.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div className="card">
                <div className="section-header">
                  <h2>1. Skills-Gap Analysis</h2>
                </div>
                <div className="skills-grid">
                  <div className="skill-col">
                    <h3>Existing Strengths</h3>
                    <div className="tag-list">
                      {activePlan.plan.skillsGap.existing.map((skill) => (
                        <span key={skill} className="tag tag-sage">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="skill-col">
                    <h3>Transferable Bridges</h3>
                    <ul className="skill-detail-list">
                      {activePlan.plan.skillsGap.transferable.map((item) => (
                        <li key={item.skill} className="skill-detail-item">
                          <strong>{item.skill}</strong>
                          <div style={{ color: "var(--muted)" }}>{item.relevance}</div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="skill-col">
                    <h3>Focus Gaps to Bridge</h3>
                    <ul className="skill-detail-list">
                      {activePlan.plan.skillsGap.missing.map((item) => (
                        <li key={item.skill} className="skill-detail-item">
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              gap: "8px",
                              alignItems: "center",
                            }}
                          >
                            <strong>{item.skill}</strong>
                            <span
                              className={`tag ${
                                item.priority === "high" ? "tag-terracotta" : "tag-amber"
                              }`}
                            >
                              {item.priority}
                            </span>
                          </div>
                          <div style={{ color: "var(--muted)", marginTop: "3px" }}>
                            {item.howToBridge}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="section-header" style={{ flexWrap: "wrap" }}>
                  <h2>2. 12-Week Re-Entry Roadmap</h2>
                  <div className="filter-pills">
                    {phases.map((phase) => (
                      <button
                        key={phase}
                        type="button"
                        className={`pill ${phaseFilter === phase ? "active" : ""}`}
                        onClick={() => setPhaseFilter(phase)}
                      >
                        {phase}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="roadmap-grid">
                  {filteredWeeks.map((week) => (
                    <article key={week.week} className="week-card">
                      <div className="week-top">
                        <span className="week-badge">
                          Week {week.week} • {week.phase}
                        </span>
                        <span className="week-hours">{week.estimatedHours} hrs</span>
                      </div>
                      <div className="week-milestone">{week.milestone}</div>
                      <ul className="week-actions">
                        {week.actions.map((act, i) => (
                          <li key={i}>{act}</li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </div>

              <div className="card">
                <div className="section-header">
                  <h2>3. Reframed Resume Summary &amp; Interview Talking Points</h2>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      void copyText("resume", activePlan.plan.reframedResumeSummary)
                    }
                  >
                    {copiedId === "resume" ? "Copied!" : "Copy Summary"}
                  </button>
                </div>

                <blockquote className="resume-quote">
                  {activePlan.plan.reframedResumeSummary}
                </blockquote>

                <div className="talking-points">
                  {activePlan.plan.interviewTalkingPoints.map((tp, idx) => {
                    const tpId = `tp-${idx}`;
                    return (
                      <div key={idx} className="talking-point">
                        <div className="talking-point-top">
                          <span className="tag tag-amber">{tp.angle}</span>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => void copyText(tpId, tp.talkingPoint)}
                          >
                            {copiedId === tpId ? "Copied!" : "Copy"}
                          </button>
                        </div>
                        <p style={{ margin: "6px 0 0", fontSize: "0.92rem" }}>{tp.talkingPoint}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="card">
                <div className="section-header">
                  <h2>4. Confidence-Building Action List</h2>
                </div>
                <div className="confidence-list">
                  {activePlan.plan.confidenceActions.map((item, idx) => {
                    const checked = Boolean(checkedMap[`${activePlan.planId}:${idx}`]);
                    return (
                      <label
                        key={idx}
                        className={`confidence-item ${checked ? "checked" : ""}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleConfidenceCheck(activePlan.planId, idx)}
                        />
                        <div>
                          <div
                            style={{
                              fontWeight: 600,
                              textDecoration: checked ? "line-through" : "none",
                            }}
                          >
                            {item.action}
                          </div>
                          <div style={{ fontSize: "0.84rem", color: "var(--muted)" }}>
                            {item.whyItHelps}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
