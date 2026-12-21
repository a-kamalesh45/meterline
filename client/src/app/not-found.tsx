import Link from "next/link";
export default function Missing() {
  return (
    <section className="panel pad empty">
      <h1>Page unavailable</h1>
      <p>
        This link may be outdated or the report may not exist. Go back home,
        start a new analysis or explore the sample reports.
      </p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href="/" className="primary">
          Home
        </Link>
        <Link href="/analysis/new" className="action">
          New analysis →
        </Link>
        <Link href="/reports" className="action">
          Sample reports →
        </Link>
      </div>
    </section>
  );
}
