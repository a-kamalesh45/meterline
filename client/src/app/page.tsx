import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MoveRight } from "lucide-react";
import Motion from "./landing-motion";
import styles from "./landing.module.css";

import localFont from "next/font/local";
import LandingNav from "./landing-nav";

const display = localFont({
  variable: "--newsreader",
  src: [
    { path: "./fonts/newsreader.woff2", weight: "500", style: "normal" },
    { path: "./fonts/newsreader-italic.woff2", weight: "500", style: "italic" },
  ],
});

const features = [
  [
    "/analysis/new",
    "21",
    "models",
    "Select a model and enter monthly requests and token counts.",
  ],
  [
    "/reports",
    "6",
    "providers",
    "Review sample reports for examples of monthly spend.",
  ],
  [
    "/analysis/sample",
    "20",
    "workloads per analysis",
    "Compare sample costs and savings for each workload.",
  ],
];

export default function Landing() {
  return (
    <div className={[styles.sheet, display.variable].join(" ")}>
      <Motion />
      <LandingNav />
      <section className={styles.hero}>
        <div className={styles.art}>
          <Image
            src="/coast.png"
            alt=""
            fill
            preload
            sizes="(max-width: 800px) 144vw, 100vw"
          />
        </div>
        <div className={styles.lead}>
          <h1>
            <span>
              <b>Chart your</b>
            </span>{" "}
            <span>
              <b>
                LLM <i>costs.</i>
              </b>
            </span>
          </h1>
          <p>
            Map monthly token usage across models and see where you could spend
            less.
          </p>
          <div className={styles.actions}>
            <Link href="/analysis/new">
              New analysis <MoveRight size={20} />
            </Link>
            <Link href="/analysis/sample">
              Sample results <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
      </section>
      <section
        id="how-it-works"
        className={styles.key}
        aria-label="Explore Meterline"
      >
        {features.map(([href, number, title, description]) => (
          <Link href={href} key={href}>
            <h2>
              <strong>{number}</strong> {title}
              <ArrowUpRight size={20} />
            </h2>
            <p>{description}</p>
          </Link>
        ))}
      </section>
      <section className={styles.method} id="methodology">
        <h2>Methodology</h2>
        <p>
          Meterline checks each workload against the model catalogue. The sample
          reports show monthly savings as the difference between current and
          optimized costs. They use illustrative figures, independent of your
          inputs.
        </p>
        <Link href="/dashboard">
          Dashboard <ArrowUpRight size={16} />
        </Link>
      </section>
    </div>
  );
}
