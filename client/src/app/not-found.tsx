import Link from "next/link";
export default function Missing() {
  return (
    <section className="panel pad empty">
      <h1>Page unavailable</h1>
      <p>
        This link may be outdated. Explore the sample reports or start a new
        analysis.
      </p>
      <Link href="/reports" className="action">
        Browse reports →
      </Link>
    </section>
  );
}
