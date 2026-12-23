export type ScreeningQuestionType =
  | "SHORT_ANSWER"
  | "PARAGRAPH"
  | "MULTIPLE_CHOICE"
  | "CHECKBOX"
  | "DROPDOWN";

export interface ScreeningQuestion {
  id: string;
  type: ScreeningQuestionType;
  label: string;
  helperText?: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
}

export interface ScreeningForm {
  id: string;
  name: string;
  description: string;
  questions: ScreeningQuestion[];
}

/**
 * Public-safe MCQ question contract for Ashoka Group ATS.
 * Security rule: Never expose correctOptionIndex or answer keys on the frontend.
 */
export interface PublicQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  marks: number;
}

export interface PublicAssessmentQuiz {
  id: string;
  name: string;
  description: string;
  timeLimitSeconds: number;
  totalMarks: number;
  negativeMarking: {
    enabled: boolean;
    deductionPerWrong: number;
  };
  questions: PublicQuizQuestion[];
}

export type EmploymentType = "Full-Time" | "Part-Time" | "Contract";
export type WorkMode = "On-Site" | "Hybrid" | "Field";

export interface CareerJob {
  atsJobId: string;
  slug: string;
  title: string;
  department: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  location: string;
  experience: string;
  salaryRange?: string;
  postedDate: string;
  summary: string;
  aboutRole: string;
  responsibilities: string[];
  qualifications: string[];
  benefits: string[];
  /** Independent ATS Screening Form linkage (null/undefined if unassigned) */
  customFormId?: string | null;
  /** Independent ATS Assessment Quiz linkage (null/undefined if unassigned) */
  customQuizId?: string | null;
  /** Inline screening form returned by live ATS public API */
  screeningForm?: ScreeningForm | null;
  /** Inline public-safe MCQ quiz returned by live ATS public API */
  assessmentQuiz?: PublicAssessmentQuiz | null;
}

export type ScreeningAnswersMap = Record<string, string | string[]>;
export type QuizAnswersMap = Record<string, number>;

export interface AtsApplicationPayload {
  atsJobId: string;
  jobSlug: string;
  jobTitle: string;
  organization: "Ashoka Group";
  brand: "Styluxe Salons";
  fullName: string;
  email: string;
  mobileNumber: string;
  resumeFile: {
    name: string;
    size: number;
    type: string;
  };
  screeningSubmission: {
    formId: string;
    formName: string;
    answers: ScreeningAnswersMap;
  } | null;
  quizSubmission: {
    quizId: string;
    quizName: string;
    answers: QuizAnswersMap;
    timedOut: boolean;
    timeSpentSeconds: number;
    startedAt: string;
    completedAt: string;
  } | null;
  submittedAt: string;
}

export interface ApplicationSubmissionResult {
  success: boolean;
  isMockSubmission: boolean;
  referenceId: string;
  atsJobId: string;
  jobTitle: string;
  linkedFormId: string | null;
  linkedFormName: string | null;
  linkedQuizId: string | null;
  linkedQuizName: string | null;
  message: string;
  payload: AtsApplicationPayload;
}

export type ApplicationStepId = "basic" | "screening" | "quiz" | "review";

export interface ApplicationStepDefinition {
  id: ApplicationStepId;
  label: string;
  shortLabel: string;
}

/**
 * Computes the exact conditional application flow for any job based on
 * independent Screening Form and Assessment Quiz assignments:
 * - Both assigned: Basic Info -> Screening Form -> MCQ Quiz -> Review & Submit
 * - Only Screening Form: Basic Info -> Screening Form -> Review & Submit
 * - Only MCQ Quiz: Basic Info -> MCQ Quiz -> Review & Submit
 * - Neither assigned: Single-step Basic Info (no stepper)
 */
export function getApplicationSteps(
  screeningForm: ScreeningForm | null,
  assessmentQuiz: PublicAssessmentQuiz | null
): ApplicationStepDefinition[] {
  const steps: ApplicationStepDefinition[] = [
    { id: "basic", label: "Basic Information", shortLabel: "Basic Info" },
  ];

  if (screeningForm) {
    steps.push({
      id: "screening",
      label: "Screening Form",
      shortLabel: "Screening",
    });
  }

  if (assessmentQuiz) {
    steps.push({
      id: "quiz",
      label: "Assessment Quiz",
      shortLabel: "MCQ Quiz",
    });
  }

  if (screeningForm || assessmentQuiz) {
    steps.push({
      id: "review",
      label: "Review & Submit",
      shortLabel: "Review",
    });
  }

  return steps;
}

/* ==========================================================================
   STATIC MOCK SCREENING FORMS (ATS-Compatible, All 5 Question Types)
   ========================================================================== */

export const MOCK_SCREENING_FORMS: Record<string, ScreeningForm> = {
  "form-stx-hair-screening-01": {
    id: "form-stx-hair-screening-01",
    name: "Styluxe Hair Artistry & Consultation Screening",
    description:
      "A brief 5-question screening form covering your salon craftsmanship, service specialties, consultation approach, and availability.",
    questions: [
      {
        id: "q-brand-specialty",
        type: "SHORT_ANSWER",
        label: "Which professional hair color or smoothing brand are you most experienced with?",
        placeholder: "e.g., L'Oréal Professionnel, Schwarzkopf, Wella, Olaplex",
        required: true,
      },
      {
        id: "q-client-consult",
        type: "PARAGRAPH",
        label:
          "Briefly describe how you handle a consultation when a guest requests a look that may risk damaging their current hair texture.",
        helperText: "Share your diagnostic and communication approach in 2–4 sentences.",
        placeholder: "Walk us through your strand assessment and recommendation steps...",
        required: true,
      },
      {
        id: "q-primary-strength",
        type: "MULTIPLE_CHOICE",
        label: "What is your primary technical specialty on the salon floor?",
        required: true,
        options: [
          "Precision Haircuts & Layered Blowouts",
          "Dimensional Balayage & Global Hair Color",
          "Keratin, Hair Botox & Botanical Hair Spa",
          "Bridal & Editorial Occasion Styling",
        ],
      },
      {
        id: "q-services-comfortable",
        type: "CHECKBOX",
        label: "Select all salon services you can independently deliver to luxury standards:",
        helperText: "Choose all that apply.",
        required: true,
        options: [
          "Unisex Precision Haircuts",
          "Ammonia-Free Global & Root Color",
          "Formaldehyde-Free Keratin / Hair Botox",
          "Scalp & Botanical Hair Spa Diagnosis",
          "Men's Fade & Beard Grooming",
        ],
      },
      {
        id: "q-joining-notice",
        type: "DROPDOWN",
        label: "What is your earliest availability to join a Styluxe studio?",
        required: true,
        options: [
          "Immediate (within 7 days)",
          "15 days notice",
          "30 days notice",
          "More than 30 days",
        ],
      },
    ],
  },
};

/* ==========================================================================
   STATIC MOCK MCQ ASSESSMENT QUIZZES (Public-Safe — No Answer Keys)
   ========================================================================== */

export const MOCK_ASSESSMENT_QUIZZES: Record<string, PublicAssessmentQuiz> = {
  "quiz-stx-salon-standards-01": {
    id: "quiz-stx-salon-standards-01",
    name: "Styluxe Salon Standards, Hygiene & Service Quiz",
    description:
      "A timed 4-question multiple-choice evaluation covering studio hygiene protocols, consultation best practices, and service safety.",
    timeLimitSeconds: 300,
    totalMarks: 8,
    negativeMarking: {
      enabled: true,
      deductionPerWrong: 0.25,
    },
    questions: [
      {
        id: "mcq-hygiene-01",
        prompt:
          "Between two consecutive client appointments at a Styluxe studio, what is the required sanitization sequence for reusable metal shears and combs?",
        options: [
          "Wipe briefly with a dry towel and place back on the station tray",
          "Clean visible debris, disinfect with hospital-grade solution, and place in the UV sterilizer cabinet",
          "Rinse with warm tap water and air-dry at the end of the shift",
          "Sanitize only at the close of business hours each evening",
        ],
        marks: 2,
      },
      {
        id: "mcq-color-02",
        prompt:
          "Before performing a first-time global hair color or chemical smoothing ritual for a new guest, which pre-service step is mandatory?",
        options: [
          "Apply color directly to dry hair without inspecting scalp condition",
          "Perform a patch/allergy sensitivity check and a strand elasticity consultation",
          "Skip consultation if the guest shows a reference photo on their phone",
          "Wash hair three times with clarifying shampoo immediately after coloring",
        ],
        marks: 2,
      },
      {
        id: "mcq-experience-03",
        prompt:
          "A scheduled guest arrives 10 minutes early while their assigned stylist is wrapping up the previous blowout. What reflects the Styluxe hospitality standard?",
        options: [
          "Ask the guest to wait outside until their exact slot begins",
          "Ignore the arrival until the stylist walks over to reception",
          "Greet warmly, seat them in the calm lounge with refreshments, and share a clear wait-time update",
          "Rush the current guest out of the chair without finishing the blowout",
        ],
        marks: 2,
      },
      {
        id: "mcq-operations-04",
        prompt:
          "How should Styluxe professionals approach product and ritual recommendations during a salon visit?",
        options: [
          "Recommend the highest-priced service regardless of hair or skin needs",
          "Tailor transparent, honest recommendations based on actual scalp, hair, or skin diagnostics",
          "Avoid discussing aftercare so the guest returns sooner for repairs",
          "Only discuss pricing after all add-on treatments have been applied",
        ],
        marks: 2,
      },
    ],
  },
};

/* ==========================================================================
   STATIC MOCK CAREERS LISTING (3 Distinct Conditional Scenarios)
   1. Both Screening Form & Assessment Quiz assigned
   2. Only Assessment Quiz assigned (customFormId: null)
   3. Neither assigned (customFormId: null, customQuizId: null)
   ========================================================================== */

export const MOCK_CAREER_JOBS: CareerJob[] = [
  {
    atsJobId: "AG-STX-2026-101",
    slug: "senior-hair-stylist-creative-director",
    title: "Senior Hair Stylist & Creative Director",
    department: "Hair Artistry",
    employmentType: "Full-Time",
    workMode: "On-Site",
    location: "Hyderabad, Telangana",
    experience: "4–8 Years",
    salaryRange: "₹4.8 – ₹7.2 LPA + Incentives",
    postedDate: "2026-12-10",
    summary:
      "Lead bespoke consultations, precision cuts, dimensional color, and keratin rituals at our flagship Jubilee Hills studio while mentoring junior stylists.",
    aboutRole:
      "As Senior Hair Stylist & Creative Director at Styluxe Salons, you will anchor the creative craft of our flagship Hyderabad studio. You will deliver effortless, editorial-quality haircuts, balayage, and botanical hair restoration rituals while upholding Styluxe's calm, hospital-grade hygiene standards and mentoring rising stylists through our Styluxe Academy benchmarks.",
    responsibilities: [
      "Conduct unhurried, personalized hair and scalp consultations before every appointment to tailor silhouettes and color palettes to each guest.",
      "Execute signature layered cuts, glossy blowouts, dimensional balayage, global ammonia-free color, and formaldehyde-free keratin/hair botox rituals.",
      "Maintain spotless workstation hygiene, UV tool sterilization protocols, and authentic product dispensing on every service.",
      "Mentor associate stylists through weekly hands-on floor demonstrations and technical quality reviews.",
      "Collaborate with the Studio Manager to elevate guest retention, membership renewals, and bridal look trials.",
    ],
    qualifications: [
      "4 to 8 years of hands-on experience in a luxury unisex salon or acclaimed hair studio.",
      "Recognized certification in advanced cutting, color chemistry, and smoothing treatments (L'Oréal, Schwarzkopf, Toni&Guy, or equivalent).",
      "Strong portfolio demonstrating modern women's and men's haircuts, balayage blends, and finishing polish.",
      "Warm, articulate guest communication skills in English and Hindi (Telugu is a plus).",
    ],
    benefits: [
      "Competitive fixed salary paired with transparent, uncapped monthly service & retail incentives.",
      "Sponsored technical masterclasses and seasonal trend certifications via Styluxe Academy.",
      "Calm, ergonomically designed studio environment with structured weekly offs and health coverage.",
      "Fast-track growth path into Regional Educator or Artistic Director roles across Styluxe Salons' expanding studio network.",
    ],
    customFormId: "form-stx-hair-screening-01",
    customQuizId: "quiz-stx-salon-standards-01",
  },
  {
    atsJobId: "AG-STX-2026-102",
    slug: "salon-studio-manager",
    title: "Salon Studio Manager",
    department: "Studio Operations",
    employmentType: "Full-Time",
    workMode: "On-Site",
    location: "Bengaluru, Karnataka",
    experience: "3–6 Years",
    salaryRange: "₹5.0 – ₹7.5 LPA + Performance Bonus",
    postedDate: "2026-12-14",
    summary:
      "Own daily studio hospitality, stylist scheduling, inventory hygiene audits, membership growth, and P&L excellence for our Indiranagar salon.",
    aboutRole:
      "The Salon Studio Manager is the heart of the Styluxe guest experience and business operations. Leading daily studio performance at Styluxe Salons, you will orchestrate seamless appointment flow, coach a multidisciplinary team of hair stylists, aestheticians, and nail specialists, safeguard our sanitation standards, and drive recurring community loyalty.",
    responsibilities: [
      "Lead day-to-day salon operations including opening/closing checklists, stylist rosters, and zero-wait appointment pacing.",
      "Ensure 100% adherence to Styluxe hygiene audits, authentic product inventory tracking, and visual studio presentation.",
      "Drive monthly revenue targets, membership sign-ups, bridal bookings, and 4.9★ guest satisfaction scores.",
      "Resolve guest feedback gracefully in real time and champion a supportive, high-trust studio team culture.",
      "Manage salon CRM POS reporting, billing accuracy, vendor replenishment, and monthly P&L reviews with regional leadership.",
    ],
    qualifications: [
      "3 to 6 years of operational leadership in luxury salons, wellness spas, or premium hospitality retail.",
      "Proven command of salon/POS booking systems, staff shift planning, inventory reconciliation, and KPI tracking.",
      "Polished leadership presence with strong coaching, conflict-resolution, and client relationship skills.",
      "Graduate degree in Hospitality, Business Management, or equivalent retail management experience.",
    ],
    benefits: [
      "Attractive base compensation with quarterly studio profitability and retention bonuses.",
      "Comprehensive leadership onboarding under Styluxe Salons' corporate retail mentors.",
      "Employee family beauty & grooming privileges across all Styluxe studios.",
      "Clear progression into Area Manager or Franchise Operations Partner roles across South India.",
    ],
    customFormId: null,
    customQuizId: "quiz-stx-salon-standards-01",
  },
  {
    atsJobId: "AG-STX-2026-103",
    slug: "front-desk-guest-experience-executive",
    title: "Front Desk & Guest Experience Executive",
    department: "Guest Hospitality",
    employmentType: "Full-Time",
    workMode: "On-Site",
    location: "Hyderabad, Telangana",
    experience: "1–3 Years",
    salaryRange: "₹2.6 – ₹3.8 LPA",
    postedDate: "2026-12-18",
    summary:
      "Be the warm, welcoming first impression at our Kompally studio — coordinating bookings, lounge hospitality, billing, and membership care.",
    aboutRole:
      "At Styluxe Salons, confidence begins the moment a guest walks through our doors. As Front Desk & Guest Experience Executive, you will curate a serene reception atmosphere, manage WhatsApp, phone, and walk-in appointment bookings smoothly, handle transparent POS checkout, and ensure every client feels genuinely cared for from arrival to farewell.",
    responsibilities: [
      "Welcome every salon guest with calm warmth, confirm consultation preferences, and coordinate smooth handoffs to stylists.",
      "Manage daily appointment calendars across phone, walk-ins, and digital booking requests to minimize guest waiting time.",
      "Process accurate POS invoicing, seasonal offer redemptions, loyalty points, and membership renewals.",
      "Keep the reception lounge, retail display shelves, and refreshment corner impeccably presented throughout the day.",
      "Follow up politely with post-visit satisfaction messages and coordinate re-booking reminders.",
    ],
    qualifications: [
      "1 to 3 years of front-desk, concierge, or customer service experience in salons, clinics, boutiques, or hospitality.",
      "Warm, composed verbal and written communication skills with strong attention to detail.",
      "Comfortable working with digital booking calendars, POS billing software, and WhatsApp Business.",
      "Well-groomed presentation aligned with Styluxe's modern, minimalist aesthetic.",
    ],
    benefits: [
      "Steady fixed salary with monthly membership referral incentives.",
      "Supportive, respectful studio culture with structured shift schedules.",
      "Complimentary monthly hair & grooming privileges and staff discounts.",
      "Growth opportunities into Assistant Studio Manager and Corporate Guest Relations across Styluxe Salons.",
    ],
    customFormId: null,
    customQuizId: null,
  },
];

/* ==========================================================================
   DATA ACCESSORS & FUTURE LIVE ATS ADAPTER
   ========================================================================== */

const ATS_API_BASE_URL = (process.env.NEXT_PUBLIC_ATS_API_URL || "").trim();

function normalizeStyluxeEmploymentType(raw?: string): EmploymentType {
  const val = String(raw || "").toLowerCase();
  if (val.includes("part")) return "Part-Time";
  if (val.includes("contract")) return "Contract";
  return "Full-Time";
}

function normalizeStyluxeWorkMode(raw?: string): WorkMode {
  const val = String(raw || "").toLowerCase();
  if (val.includes("hybrid")) return "Hybrid";
  if (val.includes("field") || val.includes("remote")) return "Field";
  return "On-Site";
}

function mapApiJobToCareerJob(raw: Record<string, unknown>): CareerJob {
  const rawQuiz = raw.assessmentQuiz as Record<string, unknown> | null | undefined;
  let assessmentQuiz: PublicAssessmentQuiz | null = null;
  if (rawQuiz && Array.isArray(rawQuiz.questions)) {
    const questions: PublicQuizQuestion[] = rawQuiz.questions.map(
      (q: Record<string, unknown>, idx: number) => ({
        id: String(q.id || `mq-${idx + 1}`),
        prompt: String(q.prompt || q.question || `Question ${idx + 1}`),
        options: Array.isArray(q.options) ? q.options.map(String) : [],
        marks: Number(q.marks) || 1,
      })
    );
    const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);
    const neg = (rawQuiz.negativeMarking as Record<string, unknown>) || {};
    assessmentQuiz = {
      id: String(rawQuiz.id || raw.customQuizId || ""),
      name: String(rawQuiz.name || "Assessment Quiz"),
      description: String(rawQuiz.description || ""),
      timeLimitSeconds: Number(rawQuiz.timeLimitSeconds) || 600,
      totalMarks,
      negativeMarking: {
        enabled: Boolean(neg.enabled),
        deductionPerWrong: Number(neg.deductionPerWrong) || 0,
      },
      questions,
    };
  }

  const rawForm = raw.screeningForm as ScreeningForm | null | undefined;

  return {
    atsJobId: String(raw.atsJobId || raw.id || ""),
    slug: String(raw.slug || ""),
    title: String(raw.title || ""),
    department: String(raw.department || "Salon Operations"),
    employmentType: normalizeStyluxeEmploymentType(String(raw.employmentType || "")),
    workMode: normalizeStyluxeWorkMode(String(raw.workMode || "")),
    location: String(raw.location || "India"),
    experience: String(raw.experience || "0–3 years"),
    salaryRange: raw.salary ? String(raw.salary) : undefined,
    postedDate: String(raw.postedAt || ""),
    summary: String(raw.summary || ""),
    aboutRole: String(raw.description || raw.summary || ""),
    responsibilities: Array.isArray(raw.responsibilities)
      ? raw.responsibilities.map(String)
      : [],
    qualifications: Array.isArray(raw.requiredSkills)
      ? raw.requiredSkills.map(String)
      : [],
    benefits: Array.isArray(raw.benefits) ? raw.benefits.map(String) : [],
    customFormId: raw.customFormId ? String(raw.customFormId) : null,
    customQuizId: raw.customQuizId ? String(raw.customQuizId) : null,
    screeningForm: rawForm || null,
    assessmentQuiz,
  };
}

export function getAllCareerJobs(): CareerJob[] {
  return [];
}

export function getCareerJobBySlug(_slug: string): CareerJob | undefined {
  return undefined;
}

export async function fetchLiveCareerJobs(): Promise<CareerJob[] | null> {
  if (!ATS_API_BASE_URL) return null;
  try {
    const res = await fetch(
      `${ATS_API_BASE_URL.replace(/\/+$/, "")}/jobs`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data?.jobs)) {
      return data.jobs.map((j: Record<string, unknown>) => mapApiJobToCareerJob(j));
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchLiveCareerJobBySlug(
  slug: string
): Promise<CareerJob | null> {
  if (!ATS_API_BASE_URL) return null;
  try {
    const res = await fetch(
      `${ATS_API_BASE_URL.replace(/\/+$/, "")}/jobs/${encodeURIComponent(slug)}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.job) {
      return mapApiJobToCareerJob(data.job as Record<string, unknown>);
    }
    return null;
  } catch {
    return null;
  }
}

export function getScreeningFormById(
  formId?: string | null
): ScreeningForm | null {
  if (!formId) return null;
  return MOCK_SCREENING_FORMS[formId] ?? null;
}

export function getAssessmentQuizById(
  quizId?: string | null
): PublicAssessmentQuiz | null {
  if (!quizId) return null;
  return MOCK_ASSESSMENT_QUIZZES[quizId] ?? null;
}

/**
 * Ashoka Group ATS Submission Adapter.
 * Submits multipart FormData directly to the live Ashoka Group ATS public careers API.
 */
export async function submitCareerApplication(
  payload: AtsApplicationPayload,
  rawResumeFile: File
): Promise<ApplicationSubmissionResult> {
  const liveAtsBaseUrl = (process.env.NEXT_PUBLIC_ATS_API_URL || "").trim();

  if (!liveAtsBaseUrl) {
    throw new Error(
      "Careers application service is currently unavailable. Please try again shortly."
    );
  }

  const formData = new FormData();
  formData.append("atsJobId", payload.atsJobId);
  formData.append("jobSlug", payload.jobSlug);
  formData.append("jobTitle", payload.jobTitle);
  formData.append("brand", payload.brand);
  formData.append("organization", payload.organization);
  formData.append("source", "styluxe-careers-web");
  formData.append("fullName", payload.fullName.trim());
  formData.append("email", payload.email.trim());
  formData.append("mobileNumber", payload.mobileNumber.trim());
  formData.append("resume", rawResumeFile, rawResumeFile.name);

  if (payload.screeningSubmission) {
    formData.append(
      "screeningSubmission",
      JSON.stringify({
        customFormId: payload.screeningSubmission.formId,
        formName: payload.screeningSubmission.formName,
        answers: payload.screeningSubmission.answers,
      })
    );
  }

  if (payload.quizSubmission) {
    const responses = Object.entries(payload.quizSubmission.answers || {}).map(
      ([questionId, selectedOptionIndex]) => ({
        questionId,
        selectedOptionIndex,
      })
    );
    formData.append(
      "quizSubmission",
      JSON.stringify({
        customQuizId: payload.quizSubmission.quizId,
        quizName: payload.quizSubmission.quizName,
        responses,
        timedOut: payload.quizSubmission.timedOut,
        timeSpentSeconds: payload.quizSubmission.timeSpentSeconds,
        startedAt: payload.quizSubmission.startedAt,
        completedAt: payload.quizSubmission.completedAt,
      })
    );
  }

  const res = await fetch(
    `${liveAtsBaseUrl.replace(/\/+$/, "")}/applications`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(
      errorBody?.message ||
        `ATS submission failed (${res.status}). Please try again shortly.`
    );
  }

  const data = await res.json();
  return {
    success: true,
    isMockSubmission: false,
    referenceId:
      data.applicationId || data.referenceId || data.id || `ATS-${payload.atsJobId}`,
    atsJobId: payload.atsJobId,
    jobTitle: payload.jobTitle,
    linkedFormId: payload.screeningSubmission?.formId ?? null,
    linkedFormName: payload.screeningSubmission?.formName ?? null,
    linkedQuizId: payload.quizSubmission?.quizId ?? null,
    linkedQuizName: payload.quizSubmission?.quizName ?? null,
    message:
      data.message ||
      "Your application has been submitted to Styluxe Salons.",
    payload,
  };
}
