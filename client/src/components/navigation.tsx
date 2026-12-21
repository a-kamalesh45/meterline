"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import {
  LayoutDashboard,
  FileText,
  SquarePlus,
  Menu,
  X,
  Compass,
  ChartNoAxesCombined,
} from "lucide-react";

const links = [
  ["/dashboard", "Dashboard", LayoutDashboard],
  ["/analysis/new", "New analysis", SquarePlus],
  ["/analysis/sample", "Sample analysis", ChartNoAxesCombined],
  ["/reports", "Sample reports", FileText],
] as const;
export default function Navigation() {
  const path = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  if (path === "/") return null;
  const brand = (
    <Link href="/" className="brand" onClick={() => drawer.current?.close()}>
      <Compass size={30} strokeWidth={1.5} />
      <span>Meterline</span>
    </Link>
  );
  const nav = (
    <nav>
      {links.map(([href, label, Icon]) => (
        <Link
          href={href}
          key={href}
          aria-current={
            href === path ||
            (href === "/reports" && path.startsWith("/reports/")) ||
            (href === "/analysis/new" && path === "/analysis/results")
              ? "page"
              : undefined
          }
          onClick={() => drawer.current?.close()}
        >
          <Icon size={18} />
          {label}
        </Link>
      ))}
    </nav>
  );
  return (
    <>
      <aside>
        {brand}
        {nav}
        <svg className="waves" viewBox="0 0 220 270" aria-hidden>
          {Array.from({ length: 34 }, (_, i) => (
            <path
              key={i}
              fill="none"
              stroke="#69bba5"
              strokeWidth=".8"
              d={`M-5 ${55 + i * 6} C75 ${260 + i * 3} 134 ${
                -100 + i * 8
              } 230 ${58 + i * 6}`}
            />
          ))}
        </svg>
      </aside>
      <header>
        {brand}
        <button
          aria-label="Open navigation"
          onClick={() => drawer.current?.showModal()}
        >
          <Menu />
        </button>
      </header>
      <dialog ref={drawer}>
        {brand}
        <button
          aria-label="Close navigation"
          onClick={() => drawer.current?.close()}
        >
          <X />
        </button>
        {nav}
      </dialog>
    </>
  );
}
