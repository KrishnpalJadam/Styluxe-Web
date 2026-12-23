"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  ClipboardCheck,
  Clock,
  FileCheck2,
  MapPin,
  RotateCcw,
  Search,
  Wallet,
  X,
} from "lucide-react";
import {
  type CareerJob,
  fetchLiveCareerJobs,
  getAssessmentQuizById,
  getScreeningFormById,
} from "./careers-data";
import { ApplyForm } from "./ApplyForm";

interface CareersClientProps {
  jobs: CareerJob[];
}

export function CareersClient({ jobs: initialJobs }: CareersClientProps) {
  const [jobs, setJobs] = useState<CareerJob[]>(initialJobs);
  const [keywordQuery, setKeywordQuery] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("All");
  const [selectedEmploymentType, setSelectedEmploymentType] = useState("All");
  const [selectedLocation, setSelectedLocation] = useState("All");

  // Accessible Quick Apply Modal state
  const [activeModalJob, setActiveModalJob] = useState<CareerJob | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchLiveCareerJobs().then((liveJobs) => {
      if (!cancelled && liveJobs) {
        setJobs(liveJobs);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const departments = useMemo(
    () => ["All", ...Array.from(new Set(jobs.map((j) => j.department)))],
    [jobs]
  );

  const employmentTypes = useMemo(
    () => ["All", ...Array.from(new Set(jobs.map((j) => j.employmentType)))],
    [jobs]
  );

  const locations = useMemo(
    () => ["All", ...Array.from(new Set(jobs.map((j) => j.location)))],
    [jobs]
  );

  const filteredJobs = useMemo(() => {
    const kw = keywordQuery.trim().toLowerCase();
    const locSearch = locationQuery.trim().toLowerCase();

    return jobs.filter((job) => {
      const matchesKeyword =
        !kw ||
        job.title.toLowerCase().includes(kw) ||
        job.department.toLowerCase().includes(kw) ||
        job.summary.toLowerCase().includes(kw) ||
        job.atsJobId.toLowerCase().includes(kw);

      const matchesLocationSearch =
        !locSearch || job.location.toLowerCase().includes(locSearch);

      const matchesDept =
        selectedDepartment === "All" || job.department === selectedDepartment;

      const matchesEmp =
        selectedEmploymentType === "All" ||
        job.employmentType === selectedEmploymentType;

      const matchesLocSelect =
        selectedLocation === "All" || job.location === selectedLocation;

      return (
        matchesKeyword &&
        matchesLocationSearch &&
        matchesDept &&
        matchesEmp &&
        matchesLocSelect
      );
    });
  }, [
    jobs,
    keywordQuery,
    locationQuery,
    selectedDepartment,
    selectedEmploymentType,
    selectedLocation,
  ]);

  const hasActiveFilters =
    keywordQuery.trim() !== "" ||
    locationQuery.trim() !== "" ||
    selectedDepartment !== "All" ||
    selectedEmploymentType !== "All" ||
    selectedLocation !== "All";

  const clearFilters = () => {
    setKeywordQuery("");
    setLocationQuery("");
    setSelectedDepartment("All");
    setSelectedEmploymentType("All");
    setSelectedLocation("All");
  };

  // Close Quick Apply modal on Escape key + lock background scroll
  useEffect(() => {
    if (!activeModalJob) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveModalJob(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeModalJob]);

  const activeModalForm = activeModalJob
    ? activeModalJob.screeningForm ?? getScreeningFormById(activeModalJob.customFormId)
    : null;
  const activeModalQuiz = activeModalJob
    ? activeModalJob.assessmentQuiz ?? getAssessmentQuizById(activeModalJob.customQuizId)
    : null;

  return (
    <section className="stx-careers-main" aria-label="Open job positions">
      <div className="stx-careers-container">
        {/* Search & Filter Panel */}
        <div className="stx-careers-filter-panel">
          <div className="stx-careers-search-row">
            <div className="stx-careers-field">
              <label htmlFor="stx-careers-keyword">Job Title or Keyword</label>
              <div className="stx-careers-input-wrap">
                <Search size={17} aria-hidden="true" />
                <input
                  id="stx-careers-keyword"
                  type="search"
                  placeholder="Search stylist, manager, guest experience..."
                  value={keywordQuery}
                  onChange={(e) => setKeywordQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="stx-careers-field">
              <label htmlFor="stx-careers-loc-search">Search Location</label>
              <div className="stx-careers-input-wrap">
                <MapPin size={17} aria-hidden="true" />
                <input
                  id="stx-careers-loc-search"
                  type="search"
                  placeholder="Search city or state (e.g., Hyderabad, Bengaluru)..."
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="stx-careers-dropdown-row">
            <div className="stx-careers-field">
              <label htmlFor="stx-careers-dept">Department</label>
              <div className="stx-careers-input-wrap">
                <select
                  id="stx-careers-dept"
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                >
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept === "All" ? "All Departments" : dept}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="stx-careers-field">
              <label htmlFor="stx-careers-emp">Employment Type</label>
              <div className="stx-careers-input-wrap">
                <select
                  id="stx-careers-emp"
                  value={selectedEmploymentType}
                  onChange={(e) => setSelectedEmploymentType(e.target.value)}
                >
                  {employmentTypes.map((type) => (
                    <option key={type} value={type}>
                      {type === "All" ? "All Employment Types" : type}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="stx-careers-field">
              <label htmlFor="stx-careers-location-select">Location</label>
              <div className="stx-careers-input-wrap">
                <select
                  id="stx-careers-location-select"
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                >
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc === "All" ? "All Locations" : loc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              className="stx-careers-clear-btn"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Clear Filters
            </button>
          </div>
        </div>

        {/* Live Result Count */}
        <div className="stx-careers-results-bar">
          <p className="stx-careers-results-count" aria-live="polite">
            Showing <strong>{filteredJobs.length}</strong> of{" "}
            <strong>{jobs.length}</strong> open{" "}
            {filteredJobs.length === 1 ? "position" : "positions"}
          </p>
          <span className="stx-careers-ats-pill">
            Styluxe Salons Careers
          </span>
        </div>

        {/* Job Cards Grid */}
        {filteredJobs.length > 0 ? (
          <div className="stx-careers-grid">
            {filteredJobs.map((job) => {
              const screeningForm =
                job.screeningForm ?? getScreeningFormById(job.customFormId);
              const assessmentQuiz =
                job.assessmentQuiz ?? getAssessmentQuizById(job.customQuizId);
              const hasAnyAssessment = Boolean(screeningForm || assessmentQuiz);

              return (
                <article key={job.atsJobId} className="stx-careers-card">
                  <div>
                    <div className="stx-careers-card-badges">
                      <span className="stx-careers-dept-badge">
                        {job.department}
                      </span>
                      <span className="stx-careers-mode-badge">
                        {job.employmentType} · {job.workMode}
                      </span>
                    </div>

                    <h2 className="stx-careers-card-title">
                      <Link href={`/careers/${job.slug}/`}>{job.title}</Link>
                    </h2>

                    <p className="stx-careers-card-summary">{job.summary}</p>

                    <ul className="stx-careers-meta-list">
                      <li>
                        <MapPin size={15} aria-hidden="true" />
                        <span>{job.location}</span>
                      </li>
                      <li>
                        <Briefcase size={15} aria-hidden="true" />
                        <span>Experience: {job.experience}</span>
                      </li>
                      {job.salaryRange && (
                        <li>
                          <Wallet size={15} aria-hidden="true" />
                          <span>{job.salaryRange}</span>
                        </li>
                      )}
                    </ul>

                    {/* Conditional Assessment Labels — Rendered ONLY when assigned */}
                    {hasAnyAssessment && (
                      <div className="stx-careers-assessments">
                        {screeningForm && (
                          <div className="stx-careers-assessment-item">
                            <span className="stx-careers-assessment-label">
                              <FileCheck2 size={13} aria-hidden="true" />
                              Screening Form Required
                            </span>
                            <span className="stx-careers-assessment-name">
                              {screeningForm.name}
                            </span>
                          </div>
                        )}

                        {assessmentQuiz && (
                          <div className="stx-careers-assessment-item">
                            <span className="stx-careers-assessment-label">
                              <ClipboardCheck size={13} aria-hidden="true" />
                              Assessment Quiz Required
                            </span>
                            <span className="stx-careers-assessment-name">
                              {assessmentQuiz.name}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="stx-careers-card-actions">
                    <Link
                      href={`/careers/${job.slug}/`}
                      className="stx-careers-btn-outline"
                    >
                      View Details
                    </Link>
                    <button
                      type="button"
                      className="stx-careers-btn-primary"
                      onClick={() => setActiveModalJob(job)}
                    >
                      Apply Now
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="stx-careers-empty">
            <Search size={30} color="#4A5D46" style={{ margin: "0 auto" }} />
            <h3>No matching roles found</h3>
            <p>
              Try clearing one or more filters or searching with a broader
              keyword or city.
            </p>
            <button
              type="button"
              className="stx-careers-btn-primary"
              onClick={clearFilters}
            >
              Reset All Filters
            </button>
          </div>
        )}
      </div>

      {/* Accessible Quick Apply Modal */}
      {activeModalJob && (
        <div
          className="stx-careers-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="stx-quick-apply-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setActiveModalJob(null);
            }
          }}
        >
          <div className="stx-careers-modal">
            <div className="stx-careers-modal-top">
              <div>
                <h2 id="stx-quick-apply-title">{activeModalJob.title}</h2>
                <p>
                  {activeModalJob.department} · {activeModalJob.location} · Ref:{" "}
                  {activeModalJob.atsJobId}
                </p>
              </div>
              <button
                type="button"
                className="stx-careers-modal-close"
                aria-label="Close application modal"
                onClick={() => setActiveModalJob(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="stx-careers-modal-body">
              <ApplyForm
                job={activeModalJob}
                screeningForm={activeModalForm}
                assessmentQuiz={activeModalQuiz}
                compactHeader
                onCloseModal={() => setActiveModalJob(null)}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
