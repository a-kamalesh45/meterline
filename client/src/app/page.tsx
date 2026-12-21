import { getReports } from "@/services/reports";
import { money } from "@/lib/format";
import { SplitBar } from "@/components/overview";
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
    "Map your usage",
    "Describe up to 20 workloads or enter request volumes and token counts manually.",
  ],
  [
    "/analysis/sample",
    "Compare models",
    "Rank eligible models by cost or quality. Route simpler requests to smaller models.",
  ],
  [
    "#methodology",
    "See the full plan",
    "Combine caching and batch pricing without counting savings twice. Explore committed capacity separately.",
  ],
];

export default function Landing() {
  const sample = getReports()[0];
  return (
    <div className={["landing", styles.sheet, display.variable].join(" ")}>
      <Motion />
      <LandingNav />
      <section className={styles.hero}>
        <div className={styles.art}>
          <Image
            src="/coast.png"
            alt=""
            fill
            loading="eager"
            fetchPriority="high"
            quality={60}
            sizes="100vw"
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
            Find lower-cost models and see how caching and routing could reduce
            your monthly AI bill. Start for free.
          </p>
          <div className={styles.actions}>
            <Link href="/analysis/new" prefetch={false}>
              New analysis <MoveRight size={20} />
            </Link>
            <Link href="/analysis/sample" prefetch={false}>
              Sample report <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
      </section>
      <section
        id="how-it-works"
        className={styles.key}
        aria-label="Explore Meterline"
      >
        {sample && (
          <div className={styles.example}>
            <p>Sample portfolio · {sample.rows.length} workloads</p>
            <h2>
              {money(sample.saved)} <i>potential monthly savings</i>
            </h2>
            <SplitBar current={sample.current} optimized={sample.optimized} />
            <p>
              {money(sample.current)} current → {money(sample.optimized)}{" "}
              optimized
            </p>
            <Link href={"/reports/" + sample.id}>
              Read the sample report ↗
            </Link>
          </div>
        )}
        {features.map(([href, title, description]) => (
          <Link href={href} key={href} prefetch={false}>
            <h2>
              {title}
              <ArrowUpRight size={20} />
            </h2>
            <p>{description}</p>
          </Link>
        ))}
      </section>
      <section className={styles.method} id="methodology">
        <h2>Methodology</h2>
        <div>
          <p>
            We use published USD token rates. Check the source and verification
            date beside each model in the workload editor. Your contract and
            regional rates may differ.
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-2 my-4 underline underline-offset-4">
            {Object.entries({
              OpenAI: "https://developers.openai.com/api/docs/pricing",
              Anthropic:
                "https://platform.claude.com/docs/en/about-claude/pricing",
              Google: "https://aistudio.google.com/docs/pricing",
              Mistral: "https://docs.mistral.ai/inference/pricing",
              DeepSeek: "https://api-docs.deepseek.com/quick_start/pricing/",
              Together: "https://docs.together.ai/docs/serverless/models",
            }).map(([name, url]) => (
              <a key={name} href={url} style={{ marginLeft: 0 }}>
                {name} ↗
              </a>
            ))}
          </div>
          <p className="mt-4">
            Task-specific tiers reflect public evidence. Basic covers simple
            tasks, good covers everyday use and frontier indicates leading
            performance. Unrated models are excluded from alternatives. Validate
            quality on your own examples.
          </p>
          <p className="mt-4">
            Estimates are free. Only description extraction uses an LLM. The
            cost engine calculates every plan from your reviewed inputs. Saved
            reports can be viewed by anyone with the link. Workload names and
            contact details stay private.
          </p>
        </div>
        <Link href="/analysis/new">
          New analysis <ArrowUpRight size={16} />
        </Link>
      </section>
    </div>
  );
}
