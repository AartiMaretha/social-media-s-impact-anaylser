import { ShieldAlert, Sparkles } from "lucide-react";
import { useFilters } from "../context/FilterContext";

const TECH_STACK = [
  "React 18 + Vite",
  "Chart.js + react-chartjs-2",
  "Axios",
  "React Router",
  "Lucide Icons",
  "Python + Flask",
  "Flask-CORS",
  "Pandas",
  "NumPy",
];

export default function AboutPage() {
  const { cleaningReport, totalDatasetRecords } = useFilters();

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">About Project</h1>
          <p className="page-subtitle">
            Research goals, dataset processing, analytical methodology, and study limitations.
          </p>
        </div>
      </div>

      <div className="about-grid">
        <section className="card">
          <h3 className="card-title">Project Introduction</h3>
          <p style={{ color: "#475569", marginTop: "8px" }}>
            <strong>Social Media Impact Analyzer</strong> is an interactive student analytics platform
            built to explore how daily social media engagement relates to students&apos; sleep duration,
            sleep quality, device habits, and demographic profiles.
          </p>
          <p style={{ color: "#475569" }}>
            Rather than relying on predictive machine learning models, the platform emphasizes transparent,
            reproducible descriptive statistics and interactive cohort filtering over real collected CSV data.
          </p>
        </section>

        <section className="card">
          <h3 className="card-title">Research Objectives</h3>
          <ul className="about-list">
            <li>Measure platform popularity and daily usage patterns across student demographics.</li>
            <li>Compare social media screen time across age groups, genders, academic levels, and devices.</li>
            <li>Examine observational associations between daily usage hours and sleep duration/quality.</li>
            <li>Compare Low (&lt;3h), Moderate (3–6h), and High (&gt;6h) screen-time cohorts dynamically.</li>
            <li>Allow researchers and students to inspect anonymized individual records via interactive filters.</li>
          </ul>
        </section>

        <section className="card">
          <h3 className="card-title">Dataset Information</h3>
          <p style={{ color: "#475569", marginTop: "8px" }}>
            The backend loads{" "}
            <strong>
              {totalDatasetRecords ? totalDatasetRecords.toLocaleString() : "4,500"} anonymized student
              records
            </strong>{" "}
            from <code>backend/dataset/students.csv</code> once at server startup.
          </p>
          <ul className="about-list">
            <li>
              <strong>Core Attributes:</strong> Anonymized Student ID, Age, Gender, Academic Level,
              Primary Social Media Platform, Daily Usage Hours, Device Type, Sleep Duration, and Sleep
              Quality Score (1–5).
            </li>
            <li>
              <strong>Privacy &amp; Anonymization:</strong> No personal names, emails, or contact details
              are collected or exposed; records are identified only by anonymized study IDs.
            </li>
          </ul>
          {cleaningReport?.decisions && (
            <>
              <div style={{ fontWeight: 600, fontSize: "13px", marginTop: "12px", color: "#0f172a" }}>
                Documented Cleaning Decisions
              </div>
              <ul className="about-list">
                {cleaningReport.decisions.map((decision, idx) => (
                  <li key={idx}>{decision}</li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card">
          <h3 className="card-title">Methodology &amp; Technology</h3>
          <p style={{ color: "#475569", marginTop: "8px" }}>
            Every chart, KPI, student table page, and insight card is dynamically computed in Python
            using Pandas and NumPy whenever global filters change—without page reloads or hardcoded
            statistics.
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "10px", fontSize: "13px", fontWeight: 600 }}>
            <Sparkles size={15} color="#2563eb" />
            <span>Technology Stack (No ML Models)</span>
          </div>
          <div className="tech-pills">
            {TECH_STACK.map((item) => (
              <span key={item} className="tech-pill">
                {item}
              </span>
            ))}
          </div>
        </section>

        <section className="card chart-span-2">
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
            <ShieldAlert size={18} color="#7c3aed" />
            <h3 className="card-title" style={{ margin: 0 }}>
              Project Limitations &amp; Causal Disclaimer
            </h3>
          </div>
          <ul className="about-list">
            <li>
              <strong>Association vs. Causation:</strong> This dataset is observational and
              cross-sectional. Correlations (such as negative Pearson <em>r</em> between screen time and
              sleep duration) indicate statistical associations, not proof that social media directly
              causes poor sleep.
            </li>
            <li>
              <strong>Self-Reported Measures:</strong> Daily usage hours, sleep duration, and sleep
              quality scores are subject to recall bias and rounding by respondents.
            </li>
            <li>
              <strong>Unmeasured Confounders:</strong> Academic workload, part-time work, stress,
              caffeine intake, and bedtime routines may influence both screen time and sleep outcomes.
            </li>
            <li>
              <strong>Generalizability:</strong> Findings reflect the collected student sample and should
              not be generalized to all populations without external validation.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
