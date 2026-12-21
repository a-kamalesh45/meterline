"use client";

import Link from "next/link";
import { Compass, Menu, MoveRight, X } from "lucide-react";
import { useRef, useState } from "react";
import styles from "./landing.module.css";

export default function LandingNav() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  return (
    <div
      className={styles.bar}
      role="navigation"
      aria-label="Main"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          close();
          toggle.current?.focus();
        }
      }}
    >
      <Link
        href="/dashboard"
        prefetch={false}
        aria-label="Meterline dashboard"
        className={styles.logo}
        onClick={close}
      >
        <Compass size={30} strokeWidth={1.55} />
        <span>Meterline</span>
      </Link>
      <button
        type="button"
        className={styles.toggle}
        ref={toggle}
        aria-expanded={open}
        aria-controls="landing-links"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <div id="landing-links" className={styles.links} data-open={open}>
        <Link href="/dashboard" onClick={close}>
          Overview
        </Link>
        <a href="#how-it-works" onClick={close}>
          How it works
        </a>
        <Link href="/analysis/sample" onClick={close}>
          Sample analysis
        </Link>
        <Link href="/reports" onClick={close} prefetch={false}>
          Sample reports
        </Link>
      </div>
      <Link
        href="/analysis/new"
        className={styles.start}
        onClick={close}
        prefetch={false}
      >
        New analysis <MoveRight size={18} />
      </Link>
    </div>
  );
}
