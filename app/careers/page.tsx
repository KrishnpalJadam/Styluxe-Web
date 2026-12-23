import type { Metadata } from "next";
import Link from "next/link";
import { Award, GraduationCap, HeartHandshake, Sparkles } from "lucide-react";
import { Header, Footer, JsonLd } from "../components";
import { fetchLiveCareerJobs } from "./careers-data";
import { CareersClient } from "./CareersClient";
import "./careers.css";

export const dynamic = "force-dynamic";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.styluxe.in";

export const metadata: Metadata = {
  title: "Careers at Styluxe Salons | Join Our Luxury Salon Team",
  description:
    "Explore open roles at Styluxe Salons. Apply for Hair Stylist, Salon Studio Manager, and Guest Experience careers across Hyderabad, Bengaluru, and India.",
  keywords: [
    "Styluxe Salons careers",
    "salon jobs India",
    "hair stylist jobs Hyderabad",
    "salon manager jobs Bengaluru",
    "Styluxe hiring",
    "luxury unisex salon hiring",
  ],
  alternates: {
    canonical: `${siteUrl}/careers/`,
  },
  openGraph: {
    title: "Careers at Styluxe Salons | Hair, Beauty & Hospitality Jobs",
    description:
      "Build your career in modern luxury hair, skincare, and salon hospitality with Styluxe Salons across India.",
    url: `${siteUrl}/careers/`,
    type: "website",
    images: [
      {
        url: "/images/styluxe/salon-interior.jpg",
        width: 1200,
        height: 900,
        alt: "Careers at Styluxe Salons luxury studio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Careers at Styluxe Salons",
    description:
      "Join certified stylists, aestheticians, and studio leaders shaping modern salon care in India.",
    images: ["/images/styluxe/salon-interior.jpg"],
  },
};

export default async function CareersPage() {
  const jobs = (await fetchLiveCareerJobs()) || [];

  const careersSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${siteUrl}/careers/#page`,
        name: "Careers at Styluxe Salons",
        url: `${siteUrl}/careers/`,
        description:
          "Current job openings at Styluxe Salons across India.",
        mainEntity: {
          "@type": "ItemList",
          itemListElement: jobs.map((job, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            url: `${siteUrl}/careers/${job.slug}/`,
            name: job.title,
          })),
        },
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
        ],
      },
    ],
  };

  return (
    <>
      <Header active="/careers" />

      <main id="top" className="stx-careers-page">
        {/* HERO SECTION */}
        <section
          className="stx-careers-hero"
          aria-labelledby="stx-careers-hero-title"
        >
          <div className="stx-careers-container">
            <div className="stx-careers-hero-grid">
              <div>
                <nav className="stx-careers-crumb" aria-label="Breadcrumb">
                  <Link href="/">Home</Link>
                  <span aria-hidden="true">/</span>
                  <span>Careers</span>
                </nav>

                <p className="stx-careers-eyebrow">
                  <img
                    src="/images/styluxe-emblem.svg"
                    alt=""
                    width={18}
                    height={18}
                    aria-hidden="true"
                  />
                  CAREERS AT STYLUXE
                </p>

                <h1 id="stx-careers-hero-title" className="stx-careers-hero-title">
                  Craft Beauty. Grow with <em>Purpose &amp; Care.</em>
                </h1>

                <p className="stx-careers-hero-lead">
                  Styluxe Salons is redefining modern unisex hair, skin, and
                  grooming studios across India. Join a calm, respectful
                  workplace that invests in your artistry, certifications, and
                  long-term career progression.
                </p>
              </div>

              <div className="stx-careers-highlights">
                <div className="stx-careers-highlight-card">
                  <span className="stx-careers-highlight-icon">
                    <GraduationCap size={19} />
                  </span>
                  <strong>Styluxe Academy Upskilling</strong>
                  <span>
                    Sponsored global hair, color, and botanical skin training.
                  </span>
                </div>

                <div className="stx-careers-highlight-card">
                  <span className="stx-careers-highlight-icon">
                    <Sparkles size={19} />
                  </span>
                  <strong>Calm Luxury Studios</strong>
                  <span>
                    Ergonomic stations, spotless hygiene, and authentic products.
                  </span>
                </div>

                <div className="stx-careers-highlight-card">
                  <span className="stx-careers-highlight-icon">
                    <Award size={19} />
                  </span>
                  <strong>Transparent Incentives</strong>
                  <span>
                    Competitive fixed pay paired with clear performance rewards.
                  </span>
                </div>

                <div className="stx-careers-highlight-card">
                  <span className="stx-careers-highlight-icon">
                    <HeartHandshake size={19} />
                  </span>
                  <strong>Pan-India Career Growth</strong>
                  <span>
                    Structured growth into Educator, Manager, and Regional roles.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE LISTING, FILTERS & QUICK APPLY MODAL */}
        <CareersClient jobs={jobs} />
      </main>

      <Footer />
      <JsonLd data={careersSchema} />
    </>
  );
}
