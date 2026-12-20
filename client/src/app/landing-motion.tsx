"use client";

import { useEffect } from "react";
import styles from "./landing.module.css";

export default function Motion() {
  useEffect(() => {
    const sheet = document.querySelector<HTMLElement>("." + styles.sheet);
    const art = sheet?.querySelector<HTMLElement>("." + styles.art);
    const key = sheet?.querySelector<HTMLElement>("." + styles.key);
    if (!sheet || !art || !key) return;

    const scroll = () =>
      sheet.classList.toggle(styles.scrolled, window.scrollY > 16);
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        key.classList.remove(styles.waiting);
        observer.disconnect();
      }
    });
    if (key.getBoundingClientRect().top >= window.innerHeight) {
      key.classList.add(styles.waiting);
      observer.observe(key);
    }

    const allow = window.matchMedia(
      "(pointer:fine) and (prefers-reduced-motion:no-preference)",
    );
    let frame = 0;
    function move(event: PointerEvent) {
      if (!allow.matches || frame || window.scrollY > window.innerHeight)
        return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const x = (0.5 - event.clientX / window.innerWidth) * 12;
        const y = (0.5 - event.clientY / window.innerHeight) * 8;
        art?.style.setProperty("translate", x + "px " + y + "px");
      });
    }
    window.addEventListener("pointermove", move);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("pointermove", move);
    };
  }, []);
  return null;
}
