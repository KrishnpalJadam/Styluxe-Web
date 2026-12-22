"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  Lock,
  Send,
  Upload,
} from "lucide-react";
import {
  type ApplicationStepId,
  type ApplicationSubmissionResult,
  type AtsApplicationPayload,
  type CareerJob,
  type PublicAssessmentQuiz,
  type QuizAnswersMap,
  type ScreeningAnswersMap,
  type ScreeningForm,
  getApplicationSteps,
  submitCareerApplication,
} from "./careers-data";

const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx"];
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function sanitizeMobileDigits(value: string): string {
  return value.replace(/\D/g, "");
}

interface ApplyFormProps {
  job: CareerJob;
  screeningForm: ScreeningForm | null;
  assessmentQuiz: PublicAssessmentQuiz | null;
  compactHeader?: boolean;
  onCloseModal?: () => void;
}

export function ApplyForm({
  job,
  screeningForm,
  assessmentQuiz,
  compactHeader = false,
  onCloseModal,
}: ApplyFormProps) {
  const steps = useMemo(
    () => getApplicationSteps(screeningForm, assessmentQuiz),
    [screeningForm, assessmentQuiz]
  );

  const isSingleStep = steps.length === 1;
  const [currentStep, setCurrentStep] = useState<ApplicationStepId>("basic");

  // Step 1 — Minimal ATS Basic Info
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  // Step 2 — Screening Form state (preserved across Back/Next)
  const [screeningAnswers, setScreeningAnswers] = useState<ScreeningAnswersMap>({});

  // Step 3 — MCQ Quiz state (public-safe, no scoring)
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizStartedAt, setQuizStartedAt] = useState<string | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    assessmentQuiz?.timeLimitSeconds ?? 0
  );
  const [timedOut, setTimedOut] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswersMap>({});

  // Submission & validation UI
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] =
    useState<ApplicationSubmissionResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Reset if job changes (e.g., modal switched between jobs)
  useEffect(() => {
    setCurrentStep("basic");
    setFullName("");
    setEmail("");
    setMobileNumber("");
    setResumeFile(null);
    setScreeningAnswers({});
    setQuizStarted(false);
    setQuizStartedAt(null);
    setRemainingSeconds(assessmentQuiz?.timeLimitSeconds ?? 0);
    setTimedOut(false);
    setQuizAnswers({});
    setErrorMessage(null);
    setIsSubmitting(false);
    setSubmissionResult(null);
  }, [job.atsJobId, assessmentQuiz?.timeLimitSeconds]);

  // Live MM:SS countdown timer once Start Assessment Quiz is clicked
  useEffect(() => {
    if (!assessmentQuiz || !quizStarted || timedOut || submissionResult) {
      return;
    }

    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setTimedOut(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [assessmentQuiz, quizStarted, timedOut, submissionResult]);

  // Validation helpers
  const validateBasicStep = (): string | null => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      return "Please enter your full name.";
    }
    const emailTrimmed = email.trim();
    if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      return "Please enter a valid email address.";
    }
    const digits = sanitizeMobileDigits(mobileNumber);
    if (digits.length < 10 || digits.length > 15) {
      return "Please enter a valid mobile number (10 to 15 digits).";
    }
    if (!resumeFile) {
      return "Please upload your resume (PDF, DOC, or DOCX, max 5 MB).";
    }
    return null;
  };

  const validateScreeningStep = (): string | null => {
    if (!screeningForm) return null;
    for (const q of screeningForm.questions) {
      if (!q.required) continue;
      const ans = screeningAnswers[q.id];
      if (q.type === "CHECKBOX") {
        if (!Array.isArray(ans) || ans.length === 0) {
          return `Please select at least one option for: "${q.label}"`;
        }
      } else if (typeof ans !== "string" || !ans.trim()) {
        return `Please complete the required question: "${q.label}"`;
      }
    }
    return null;
  };

  const validateQuizStep = (): string | null => {
    if (!assessmentQuiz) return null;
    if (!quizStarted) {
      return "Please click 'Start Assessment Quiz' to complete the required evaluation.";
    }
    if (timedOut) {
      // Timed out answers are automatically locked; allow continuing to review/submit
      return null;
    }
    const answeredCount = assessmentQuiz.questions.filter(
      (q) => typeof quizAnswers[q.id] === "number"
    ).length;
    if (answeredCount < assessmentQuiz.questions.length) {
      return `Please answer all ${assessmentQuiz.questions.length} assessment questions before continuing (${answeredCount}/${assessmentQuiz.questions.length} answered).`;
    }
    return null;
  };

  const isBasicValid = validateBasicStep() === null;
  const isScreeningValid = validateScreeningStep() === null;
  const isQuizValid = validateQuizStep() === null;

  const currentStepIndex = steps.findIndex((s) => s.id === currentStep);

  const canNavigateToStep = (targetId: ApplicationStepId): boolean => {
    const targetIdx = steps.findIndex((s) => s.id === targetId);
    if (targetIdx <= currentStepIndex) return true;
    // Prevent bypassing any required preceding step
    for (let i = 0; i < targetIdx; i++) {
      const stepId = steps[i].id;
      if (stepId === "basic" && !isBasicValid) return false;
      if (stepId === "screening" && !isScreeningValid) return false;
      if (stepId === "quiz" && !isQuizValid) return false;
    }
    return true;
  };

  const handleResumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext)
    );
    const hasAllowedMime = !file.type || ALLOWED_MIME_TYPES.has(file.type);

    if (!hasAllowedExt || !hasAllowedMime) {
      setErrorMessage("Unsupported file type. Please upload a PDF, DOC, or DOCX resume.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_RESUME_BYTES) {
      setErrorMessage("File size exceeds 5 MB. Please upload a smaller resume file.");
      e.target.value = "";
      return;
    }

    setResumeFile(file);
  };

  const handleCheckboxToggle = (questionId: string, option: string) => {
    setScreeningAnswers((prev) => {
      const existing = Array.isArray(prev[questionId])
        ? (prev[questionId] as string[])
        : [];
      const next = existing.includes(option)
        ? existing.filter((item) => item !== option)
        : [...existing, option];
      return { ...prev, [questionId]: next };
    });
  };

  const handleStartQuiz = () => {
    setErrorMessage(null);
    setQuizStarted(true);
    setQuizStartedAt(new Date().toISOString());
    setRemainingSeconds(assessmentQuiz?.timeLimitSeconds ?? 300);
    setTimedOut(false);
  };

  const handleNext = () => {
    setErrorMessage(null);
    if (currentStep === "basic") {
      const err = validateBasicStep();
      if (err) {
        setErrorMessage(err);
        return;
      }
    } else if (currentStep === "screening") {
      const err = validateScreeningStep();
      if (err) {
        setErrorMessage(err);
        return;
      }
    } else if (currentStep === "quiz") {
      const err = validateQuizStep();
      if (err) {
        setErrorMessage(err);
        return;
      }
    }

    const nextStep = steps[currentStepIndex + 1];
    if (nextStep) {
      setCurrentStep(nextStep.id);
    }
  };

  const handleBack = () => {
    setErrorMessage(null);
    const prevStep = steps[currentStepIndex - 1];
    if (prevStep) {
      setCurrentStep(prevStep.id);
    }
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const basicErr = validateBasicStep();
    if (basicErr) {
      setCurrentStep("basic");
      setErrorMessage(basicErr);
      return;
    }

    const screeningErr = validateScreeningStep();
    if (screeningErr) {
      setCurrentStep("screening");
      setErrorMessage(screeningErr);
      return;
    }

    const quizErr = validateQuizStep();
    if (quizErr) {
      setCurrentStep("quiz");
      setErrorMessage(quizErr);
      return;
    }

    if (!resumeFile) {
      setErrorMessage("Please upload your resume before submitting.");
      return;
    }

    const nowIso = new Date().toISOString();
    const totalLimit = assessmentQuiz?.timeLimitSeconds ?? 0;
    const spentSeconds = assessmentQuiz
      ? Math.min(totalLimit, Math.max(0, totalLimit - remainingSeconds))
      : 0;

    const payload: AtsApplicationPayload = {
      atsJobId: job.atsJobId,
      jobSlug: job.slug,
      jobTitle: job.title,
      organization: "Ashoka Group",
      brand: "Styluxe Salons",
      fullName: fullName.trim(),
      email: email.trim(),
      mobileNumber: mobileNumber.trim(),
      resumeFile: {
        name: resumeFile.name,
        size: resumeFile.size,
        type: resumeFile.type || "application/octet-stream",
      },
      screeningSubmission: screeningForm
        ? {
            formId: screeningForm.id,
            formName: screeningForm.name,
            answers: screeningAnswers,
          }
        : null,
      quizSubmission: assessmentQuiz
        ? {
            quizId: assessmentQuiz.id,
            quizName: assessmentQuiz.name,
            answers: quizAnswers,
            timedOut,
            timeSpentSeconds: spentSeconds,
            startedAt: quizStartedAt || nowIso,
            completedAt: nowIso,
          }
        : null,
      submittedAt: nowIso,
    };

    try {
      setIsSubmitting(true);
      const res = await submitCareerApplication(payload, resumeFile);
      setSubmissionResult(res);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to submit application right now. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Confirmation View
  if (submissionResult) {
    return (
      <div className="stx-careers-confirmation" role="status" aria-live="polite">
        {submissionResult.isMockSubmission && (
          <span className="stx-careers-demo-badge">
            <Info size={13} /> Demo Preview Confirmation (Static Mock Mode)
          </span>
        )}

        <h4>Application Received</h4>
        <p>{submissionResult.message}</p>

        <div className="stx-careers-ref-list">
          <div className="stx-careers-ref-row">
            <span>Demo Reference ID</span>
            <code>{submissionResult.referenceId}</code>
          </div>
          <div className="stx-careers-ref-row">
            <span>ATS Job ID</span>
            <code>{submissionResult.atsJobId}</code>
          </div>
          <div className="stx-careers-ref-row">
            <span>Candidate</span>
            <code>{submissionResult.payload.fullName}</code>
          </div>
          <div className="stx-careers-ref-row">
            <span>Email</span>
            <code>{submissionResult.payload.email}</code>
          </div>
          {submissionResult.linkedFormId && (
            <div className="stx-careers-ref-row">
              <span>Linked Screening Form ID</span>
              <code>{submissionResult.linkedFormId}</code>
            </div>
          )}
          {submissionResult.linkedQuizId && (
            <div className="stx-careers-ref-row">
              <span>Linked Assessment Quiz ID</span>
              <code>{submissionResult.linkedQuizId}</code>
            </div>
          )}
        </div>

        <div className="stx-careers-form-actions">
          {onCloseModal ? (
            <button
              type="button"
              className="stx-careers-btn-primary"
              onClick={onCloseModal}
            >
              Done
            </button>
          ) : (
            <button
              type="button"
              className="stx-careers-btn-outline"
              onClick={() => {
                setSubmissionResult(null);
                setCurrentStep("basic");
                setFullName("");
                setEmail("");
                setMobileNumber("");
                setResumeFile(null);
                setScreeningAnswers({});
                setQuizStarted(false);
                setQuizStartedAt(null);
                setRemainingSeconds(assessmentQuiz?.timeLimitSeconds ?? 0);
                setTimedOut(false);
                setQuizAnswers({});
              }}
            >
              Submit Another Demo Application
            </button>
          )}
        </div>
      </div>
    );
  }

  const answeredQuizCount = assessmentQuiz
    ? assessmentQuiz.questions.filter(
        (q) => typeof quizAnswers[q.id] === "number"
      ).length
    : 0;

  return (
    <form
      onSubmit={handleFinalSubmit}
      className="stx-careers-form-stack"
      noValidate
    >
      {!compactHeader && (
        <div className="stx-careers-apply-header">
          <h3>Apply for this Role</h3>
          <p>
            {isSingleStep
              ? "Quick 1-step application — upload your resume to apply."
              : `${steps.length}-step application for Styluxe Salons.`}
          </p>
        </div>
      )}

      {/* Multi-Step Progress Stepper (Hidden for single-step jobs with neither form nor quiz) */}
      {!isSingleStep && (
        <nav className="stx-careers-stepper" aria-label="Application steps">
          {steps.map((step, idx) => {
            const isActive = step.id === currentStep;
            const isDone =
              idx < currentStepIndex &&
              ((step.id === "basic" && isBasicValid) ||
                (step.id === "screening" && isScreeningValid) ||
                (step.id === "quiz" && isQuizValid));
            const allowed = canNavigateToStep(step.id);

            return (
              <button
                key={step.id}
                type="button"
                className={`stx-careers-step-btn ${
                  isActive ? "is-active" : ""
                } ${isDone ? "is-done" : ""}`}
                disabled={!allowed}
                aria-current={isActive ? "step" : undefined}
                onClick={() => {
                  if (allowed) {
                    setErrorMessage(null);
                    setCurrentStep(step.id);
                  }
                }}
              >
                <span className="stx-careers-step-num">
                  {isDone ? <Check size={12} /> : idx + 1}
                </span>
                <span>{step.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* ================================================================
          STEP 1: BASIC INFORMATION (Strictly Minimal)
         ================================================================ */}
      {currentStep === "basic" && (
        <div className="stx-careers-form-stack">
          <div className="stx-careers-form-group">
            <label
              htmlFor={`stx-name-${job.atsJobId}`}
              className="stx-careers-form-label"
            >
              Full Name <span className="stx-careers-required">*</span>
            </label>
            <input
              id={`stx-name-${job.atsJobId}`}
              type="text"
              className="stx-careers-text-input"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
              required
            />
          </div>

          <div className="stx-careers-basic-grid">
            <div className="stx-careers-form-group">
              <label
                htmlFor={`stx-email-${job.atsJobId}`}
                className="stx-careers-form-label"
              >
                Email Address <span className="stx-careers-required">*</span>
              </label>
              <input
                id={`stx-email-${job.atsJobId}`}
                type="email"
                className="stx-careers-text-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="stx-careers-form-group">
              <label
                htmlFor={`stx-mobile-${job.atsJobId}`}
                className="stx-careers-form-label"
              >
                Mobile Number <span className="stx-careers-required">*</span>
              </label>
              <input
                id={`stx-mobile-${job.atsJobId}`}
                type="tel"
                className="stx-careers-text-input"
                placeholder="+91 98765 43210"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                autoComplete="tel"
                required
              />
            </div>
          </div>
          <span className="stx-careers-helper" style={{ marginTop: "-10px" }}>
            Used for interview updates and scheduling (10–15 digits for mobile).
          </span>

          <div className="stx-careers-form-group">
            <label
              htmlFor={`stx-resume-${job.atsJobId}`}
              className="stx-careers-form-label"
            >
              Resume Upload <span className="stx-careers-required">*</span>
            </label>

            {resumeFile ? (
              <div className="stx-careers-file-chip">
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    minWidth: 0,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  <FileText size={16} style={{ flexShrink: 0 }} />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                    {resumeFile.name} ({formatBytes(resumeFile.size)})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setResumeFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="stx-careers-upload-box">
                <Upload size={20} color="#4A5D46" />
                <strong>Click to upload your resume</strong>
                <span>PDF, DOC, or DOCX · Max 5 MB</span>
                <input
                  ref={fileInputRef}
                  id={`stx-resume-${job.atsJobId}`}
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleResumeChange}
                  required
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================
          STEP 2: SCREENING FORM (Dynamic — All 5 ATS Question Types)
         ================================================================ */}
      {currentStep === "screening" && screeningForm && (
        <div className="stx-careers-form-stack">
          <div
            style={{
              padding: "12px 14px",
              borderRadius: "10px",
              background: "#f4f1ea",
              border: "1px solid rgba(13, 59, 38, 0.1)",
            }}
          >
            <strong
              style={{
                display: "block",
                fontSize: "13.5px",
                color: "#0d3b26",
                marginBottom: "3px",
              }}
            >
              {screeningForm.name}
            </strong>
            <span style={{ fontSize: "12.5px", color: "#56625b" }}>
              {screeningForm.description}
            </span>
          </div>

          {screeningForm.questions.map((q, qIdx) => {
            const val = screeningAnswers[q.id];
            const inputId = `stx-sq-${job.atsJobId}-${q.id}`;

            return (
              <div key={q.id} className="stx-careers-form-group">
                <label htmlFor={inputId} className="stx-careers-form-label">
                  {qIdx + 1}. {q.label}
                  {q.required && (
                    <span className="stx-careers-required">*</span>
                  )}
                </label>

                {q.helperText && (
                  <span className="stx-careers-helper">{q.helperText}</span>
                )}

                {q.type === "SHORT_ANSWER" && (
                  <input
                    id={inputId}
                    type="text"
                    className="stx-careers-text-input"
                    placeholder={q.placeholder || "Type your answer"}
                    value={typeof val === "string" ? val : ""}
                    onChange={(e) =>
                      setScreeningAnswers((prev) => ({
                        ...prev,
                        [q.id]: e.target.value,
                      }))
                    }
                    required={q.required}
                  />
                )}

                {q.type === "PARAGRAPH" && (
                  <textarea
                    id={inputId}
                    className="stx-careers-textarea"
                    placeholder={q.placeholder || "Write your response"}
                    value={typeof val === "string" ? val : ""}
                    onChange={(e) =>
                      setScreeningAnswers((prev) => ({
                        ...prev,
                        [q.id]: e.target.value,
                      }))
                    }
                    required={q.required}
                  />
                )}

                {q.type === "DROPDOWN" && (
                  <select
                    id={inputId}
                    className="stx-careers-select"
                    value={typeof val === "string" ? val : ""}
                    onChange={(e) =>
                      setScreeningAnswers((prev) => ({
                        ...prev,
                        [q.id]: e.target.value,
                      }))
                    }
                    required={q.required}
                  >
                    <option value="">Select an option</option>
                    {(q.options || []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                )}

                {q.type === "MULTIPLE_CHOICE" && (
                  <div
                    className="stx-careers-options-list"
                    role="radiogroup"
                    aria-labelledby={inputId}
                  >
                    {(q.options || []).map((opt) => {
                      const checked = val === opt;
                      return (
                        <label
                          key={opt}
                          className={`stx-careers-option-row ${
                            checked ? "is-selected" : ""
                          }`}
                        >
                          <input
                            type="radio"
                            name={inputId}
                            value={opt}
                            checked={checked}
                            onChange={() =>
                              setScreeningAnswers((prev) => ({
                                ...prev,
                                [q.id]: opt,
                              }))
                            }
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {q.type === "CHECKBOX" && (
                  <div className="stx-careers-options-list">
                    {(q.options || []).map((opt) => {
                      const selectedList = Array.isArray(val) ? val : [];
                      const checked = selectedList.includes(opt);
                      return (
                        <label
                          key={opt}
                          className={`stx-careers-option-row ${
                            checked ? "is-selected" : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleCheckboxToggle(q.id, opt)}
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ================================================================
          STEP 3: MCQ ASSESSMENT QUIZ (Timed, Auto-Lock, No Client Scoring)
         ================================================================ */}
      {currentStep === "quiz" && assessmentQuiz && (
        <div className="stx-careers-form-stack">
          {!quizStarted ? (
            <div className="stx-careers-quiz-intro">
              <h4>{assessmentQuiz.name}</h4>
              <p>{assessmentQuiz.description}</p>

              <div className="stx-careers-quiz-specs">
                <div className="stx-careers-quiz-spec">
                  <strong>{assessmentQuiz.questions.length}</strong>
                  <span>Questions</span>
                </div>
                <div className="stx-careers-quiz-spec">
                  <strong>{assessmentQuiz.totalMarks}</strong>
                  <span>Total Marks</span>
                </div>
                <div className="stx-careers-quiz-spec">
                  <strong>{formatTimer(assessmentQuiz.timeLimitSeconds)}</strong>
                  <span>Time Limit</span>
                </div>
              </div>

              {assessmentQuiz.negativeMarking.enabled && (
                <div className="stx-careers-neg-notice">
                  <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
                  <span>
                    <strong>Negative Marking Active:</strong>{" "}
                    {assessmentQuiz.negativeMarking.deductionPerWrong} marks will
                    be deducted per incorrect response during ATS evaluation.
                  </span>
                </div>
              )}

              <button
                type="button"
                className="stx-careers-btn-primary"
                style={{ width: "100%" }}
                onClick={handleStartQuiz}
              >
                <Clock size={15} /> Start Assessment Quiz
              </button>
            </div>
          ) : (
            <>
              <div
                className={`stx-careers-timer-bar ${
                  timedOut
                    ? "is-expired"
                    : remainingSeconds <= 45
                    ? "is-warning"
                    : ""
                }`}
                role="timer"
                aria-live="polite"
              >
                <span style={{ fontSize: "12.5px", fontWeight: 600 }}>
                  {timedOut ? (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Lock size={14} /> Time Expired — Answers Locked
                    </span>
                  ) : (
                    `${answeredQuizCount} of ${assessmentQuiz.questions.length} answered`
                  )}
                </span>
                <span className="stx-careers-timer-clock">
                  <Clock size={15} /> {formatTimer(remainingSeconds)}
                </span>
              </div>

              {assessmentQuiz.negativeMarking.enabled && (
                <div className="stx-careers-neg-notice" style={{ marginBottom: 0 }}>
                  <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
                  <span>
                    Negative marking: −
                    {assessmentQuiz.negativeMarking.deductionPerWrong} marks per
                    wrong answer. Answers are evaluated securely server-side by
                    our hiring team.
                  </span>
                </div>
              )}

              {assessmentQuiz.questions.map((q, idx) => {
                const chosenIdx = quizAnswers[q.id];
                return (
                  <div key={q.id} className="stx-careers-quiz-qcard">
                    <div className="stx-careers-quiz-qhead">
                      <span>Question {idx + 1}</span>
                      <span>{q.marks} Marks</span>
                    </div>
                    <p className="stx-careers-quiz-prompt">{q.prompt}</p>
                    <div className="stx-careers-options-list">
                      {q.options.map((opt, optIdx) => {
                        const selected = chosenIdx === optIdx;
                        return (
                          <label
                            key={opt}
                            className={`stx-careers-option-row ${
                              selected ? "is-selected" : ""
                            } ${timedOut ? "is-locked" : ""}`}
                          >
                            <input
                              type="radio"
                              name={`quiz-${job.atsJobId}-${q.id}`}
                              checked={selected}
                              disabled={timedOut}
                              onChange={() => {
                                if (timedOut) return;
                                setQuizAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: optIdx,
                                }));
                              }}
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}

      {/* ================================================================
          STEP 4: REVIEW & SUBMIT
         ================================================================ */}
      {currentStep === "review" && (
        <div className="stx-careers-form-stack">
          <div className="stx-careers-review-block">
            <div className="stx-careers-review-head">
              <strong>Basic Information</strong>
              <button
                type="button"
                className="stx-careers-edit-link"
                onClick={() => setCurrentStep("basic")}
              >
                Edit
              </button>
            </div>
            <ul className="stx-careers-review-rows">
              <li>
                Full Name: <strong>{fullName}</strong>
              </li>
              <li>
                Email Address: <strong>{email}</strong>
              </li>
              <li>
                Mobile Number: <strong>{mobileNumber}</strong>
              </li>
              <li>
                Resume:{" "}
                <strong>
                  {resumeFile
                    ? `${resumeFile.name} (${formatBytes(resumeFile.size)})`
                    : "Not attached"}
                </strong>
              </li>
            </ul>
          </div>

          {screeningForm && (
            <div className="stx-careers-review-block">
              <div className="stx-careers-review-head">
                <strong>Screening Form</strong>
                <button
                  type="button"
                  className="stx-careers-edit-link"
                  onClick={() => setCurrentStep("screening")}
                >
                  Edit
                </button>
              </div>
              <ul className="stx-careers-review-rows">
                <li>
                  Form: <strong>{screeningForm.name}</strong>
                </li>
                <li>
                  Status:{" "}
                  <strong style={{ color: "#0d3b26" }}>
                    <CheckCircle2
                      size={13}
                      style={{ display: "inline", verticalAlign: "-2px" }}
                    />{" "}
                    All {screeningForm.questions.length} responses completed
                  </strong>
                </li>
              </ul>
            </div>
          )}

          {assessmentQuiz && (
            <div className="stx-careers-review-block">
              <div className="stx-careers-review-head">
                <strong>Assessment Quiz</strong>
                {!timedOut ? (
                  <button
                    type="button"
                    className="stx-careers-edit-link"
                    onClick={() => setCurrentStep("quiz")}
                  >
                    Review Answers
                  </button>
                ) : (
                  <span
                    style={{
                      fontSize: "11.5px",
                      fontWeight: 600,
                      color: "#7f1d1d",
                    }}
                  >
                    Locked (Timed Out)
                  </span>
                )}
              </div>
              <ul className="stx-careers-review-rows">
                <li>
                  Quiz: <strong>{assessmentQuiz.name}</strong>
                </li>
                <li>
                  Questions Answered:{" "}
                  <strong>
                    {answeredQuizCount} / {assessmentQuiz.questions.length}
                  </strong>
                </li>
                <li>
                  Time Status:{" "}
                  <strong>
                    {timedOut
                      ? "Timer reached 00:00 (auto-locked)"
                      : `Completed with ${formatTimer(remainingSeconds)} remaining`}
                  </strong>
                </li>
              </ul>
            </div>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="stx-careers-error-box" role="alert">
          {errorMessage}
        </div>
      )}

      {/* Navigation & Submit Buttons */}
      <div className="stx-careers-form-actions">
        {currentStepIndex > 0 && (
          <button
            type="button"
            className="stx-careers-btn-outline"
            onClick={handleBack}
            disabled={isSubmitting}
          >
            <ArrowLeft size={14} /> Back
          </button>
        )}

        {isSingleStep || currentStep === "review" ? (
          <button
            type="submit"
            className="stx-careers-btn-primary"
            disabled={isSubmitting}
          >
            <Send size={14} />
            {isSubmitting ? "Submitting..." : "Submit Application"}
          </button>
        ) : (
          <button
            type="button"
            className="stx-careers-btn-primary"
            onClick={handleNext}
            disabled={currentStep === "quiz" && !quizStarted}
          >
            Continue <ArrowRight size={14} />
          </button>
        )}
      </div>
    </form>
  );
}
