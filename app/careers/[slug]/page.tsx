import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  MapPin,
  Wallet,
} from "lucide-react";
import { Header, Footer, JsonLd } from "../../components";
import {
  getAllCareerJobs,
  getAssessmentQuizById,
  getCareerJobBySlug,
  getScreeningFormById,
} from "../careers-data";
import { ApplyForm } from "../ApplyForm";
import "../careers.css";

export const dynamic = "force-static";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.styluxe.in";

export async function generateStaticParams() {
  return getAllCareerJobs().map((job) => ({ slug: job.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const job = getCareerJobBySlug(slug);

  if (!job) {
    return {
      title: "Role Not Found | Styluxe Salons Careers",
      description: "The requested job opening could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const canonical = `${siteUrl}/careers/${job.slug}/`;
  const title = `${job.title} (${job.location}) | Careers at Styluxe Salons`;
  const description = `${job.summary} Apply directly for ${job.title} (${job.employmentType}, ${job.experience}) at Styluxe Salons.`;

  return {
    title,
    description,
    keywords: [
      job.title,
      `${job.department} jobs`,
      `Styluxe Salons careers ${job.location}`,
      "Styluxe Salons hiring",
      "luxury salon jobs India",
    ],
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      images: [
        {
          url: "/images/styluxe/salon-interior.jpg",
          width: 1200,
          height: 900,
          alt: `${job.title} at Styluxe Salons`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/images/styluxe/salon-interior.jpg"],
    },
  };
}

export default async function JobDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const job = getCareerJobBySlug(slug);

  if (!job) {
    notFound();
  }

  const screeningForm = getScreeningFormById(job.customFormId);
  const assessmentQuiz = getAssessmentQuizById(job.customQuizId);
  const hasSelectionAssessments = Boolean(screeningForm || assessmentQuiz);

  const jobUrl = `${siteUrl}/careers/${job.slug}/`;
  const [cityName, regionName] = job.location.split(",").map((s) => s.trim());

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "JobPosting",
        "@id": `${jobUrl}#job`,
        title: job.title,
        description: `${job.aboutRole} Responsibilities: ${job.responsibilities.join(
          " "
        )}`,
        datePosted: job.postedDate,
        employmentType:
          job.employmentType === "Full-Time"
            ? "FULL_TIME"
            : job.employmentType === "Part-Time"
              ? "PART_TIME"
              : "CONTRACTOR",
        identifier: {
          "@type": "PropertyValue",
          name: "Styluxe Salons ATS",
          value: job.atsJobId,
        },
        hiringOrganization: {
          "@type": "Organization",
          name: "Styluxe Salons",
          sameAs: siteUrl,
          logo: `${siteUrl}/images/styluxe-emblem.svg`,
        },
        jobLocation: {
          "@type": "Place",
          address: {
            "@type": "PostalAddress",
            addressLocality: cityName || job.location,
            addressRegion: regionName || "India",
            addressCountry: "IN",
          },
        },
        directApply: true,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
          {
            "@type": "ListItem",
            position: 2,
            name: "Careers",
            item: `${siteUrl}/careers/`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: job.title,
            item: jobUrl,
          },
        ],
      },
    ],
  };

  return (
    <>
      <Header active="/careers" />

      <main id="top" className="stx-careers-page">
        {/* JOB HEADER & BREADCRUMB */}
        <header className="stx-careers-detail-header">
          <div className="stx-careers-container">
            <nav className="stx-careers-crumb" aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link href="/careers/">Careers</Link>
              <span aria-hidden="true">/</span>
              <span>{job.title}</span>
            </nav>

            <div>
              <Link href="/careers/" className="stx-careers-back-link">
                <ArrowLeft size={15} aria-hidden="true" />
                Back to All Open Roles
              </Link>
            </div>

            <div className="stx-careers-card-badges">
              <span className="stx-careers-dept-badge">{job.department}</span>
              <span className="stx-careers-mode-badge">
                {job.employmentType} · {job.workMode}
              </span>
              {/* <span className="stx-careers-ref-badge">
                ATS Job Ref: {job.atsJobId}
              </span> */}
            </div>

            <h1 className="stx-careers-detail-title">{job.title}</h1>

            <div className="stx-careers-detail-meta">
              <span>
                <MapPin size={15} aria-hidden="true" />
                {job.location}
              </span>
              <span>
                <Briefcase size={15} aria-hidden="true" />
                Experience: {job.experience}
              </span>
              {job.salaryRange && (
                <span>
                  <Wallet size={15} aria-hidden="true" />
                  {job.salaryRange}
                </span>
              )}
              <span>
                <Clock size={15} aria-hidden="true" />
                Posted {job.postedDate}
              </span>
            </div>
          </div>
        </header>

        {/* BODY & STICKY APPLY SIDEBAR */}
        <section className="stx-careers-detail-body">
          <div className="stx-careers-container">
            <div className="stx-careers-detail-layout">
              {/* LEFT COLUMN: ROLE DETAILS */}
              <div className="stx-careers-detail-content">
                <article className="stx-careers-section-card">
                  <h2>About the Role</h2>
                  <p>{job.aboutRole}</p>
                </article>

                <article className="stx-careers-section-card">
                  <h2>Key Responsibilities</h2>
                  <ul className="stx-careers-bullet-list">
                    {job.responsibilities.map((item) => (
                      <li key={item}>
                        <CheckCircle2 size={16} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>

                <article className="stx-careers-section-card">
                  <h2>Required Skills &amp; Qualifications</h2>
                  <ul className="stx-careers-bullet-list">
                    {job.qualifications.map((item) => (
                      <li key={item}>
                        <CheckCircle2 size={16} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>

                <article className="stx-careers-section-card">
                  <h2>Why Join Us / Benefits</h2>
                  <ul className="stx-careers-bullet-list">
                    {job.benefits.map((item) => (
                      <li key={item}>
                        <CheckCircle2 size={16} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>

                {/* SELECTION PROCESS — Rendered ONLY when Screening Form and/or Assessment Quiz is assigned */}
                {hasSelectionAssessments && (
                  <article className="stx-careers-section-card">
                    <h2>Selection Process</h2>
                    <p>
                      To streamline shortlisting for Styluxe Salons, this role
                      includes the following integrated{" "}
                      {screeningForm && assessmentQuiz
                        ? "assessments"
                        : "assessment"}{" "}
                      directly inside your application:
                    </p>

                    <div className="stx-careers-selection-list">
                      {screeningForm && (
                        <div className="stx-careers-selection-item">
                          <span className="stx-careers-selection-icon">
                            <FileCheck2 size={18} aria-hidden="true" />
                          </span>
                          <div>
                            <strong>
                              Screening Form: {screeningForm.name}
                            </strong>
                            <p>{screeningForm.description}</p>
                            <div className="stx-careers-selection-meta">
                              <span>
                                {screeningForm.questions.length} Questions
                              </span>
                              <span>Untimed</span>
                            </div>
                          </div>
                        </div>
                      )}

                      {assessmentQuiz && (
                        <div className="stx-careers-selection-item">
                          <span className="stx-careers-selection-icon">
                            <ClipboardCheck size={18} aria-hidden="true" />
                          </span>
                          <div>
                            <strong>
                              Assessment Quiz: {assessmentQuiz.name}
                            </strong>
                            <p>{assessmentQuiz.description}</p>
                            <div className="stx-careers-selection-meta">
                              <span>
                                {assessmentQuiz.questions.length} MCQs ·{" "}
                                {assessmentQuiz.totalMarks} Marks
                              </span>
                              <span>
                                {Math.floor(assessmentQuiz.timeLimitSeconds / 60)}{" "}
                                min Timer
                              </span>
                              {assessmentQuiz.negativeMarking.enabled && (
                                <span>
                                  Negative Marking: −
                                  {
                                    assessmentQuiz.negativeMarking
                                      .deductionPerWrong
                                  }
                                  /wrong
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                )}
              </div>

              {/* RIGHT COLUMN: STICKY APPLY SIDEBAR */}
              <aside
                className="stx-careers-sidebar"
                id="apply"
                aria-label="Job application form"
              >
                <ApplyForm
                  job={job}
                  screeningForm={screeningForm}
                  assessmentQuiz={assessmentQuiz}
                />
              </aside>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <JsonLd data={schema} />
    </>
  );
}
