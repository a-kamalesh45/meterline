"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useRef } from "react";
import { Compass, Menu, X, MoveRight } from "lucide-react";
const links = [
  ["/dashboard", "Overview"],
  ["/reports", "Reports"],
  ["/analysis/sample", "Sample analysis"],
];
export default function Navigation() {
  const path = usePathname(),
    toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  if (path === "/") return null;
  const close = () => setOpen(false);
  return (
    <header className="mast">
      <nav
        aria-label="Main"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) close();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            close();
            toggle.current?.focus();
          }
        }}
      >
        <Link href="/" className="brand" onClick={close}>
          <Compass size={30} strokeWidth={1.55} />
          <span>Meterline</span>
        </Link>
        <button
          ref={toggle}
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="main-links"
          aria-label={open ? "Close navigation" : "Open navigation"}
        >
          {open ? <X /> : <Menu />}
        </button>
        <div id="main-links" data-open={open}>
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              onClick={close}
              aria-current={
                path === href || path.startsWith(href + "/")
                  ? "page"
                  : undefined
              }
            >
              {label}
            </Link>
          ))}
        </div>
        <Link className="primary" href="/analysis/new" onClick={close}>
          New analysis <MoveRight size={18} />
        </Link>
      </nav>
    </header>
  );
}
