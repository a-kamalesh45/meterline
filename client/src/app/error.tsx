"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="panel pad empty" role="alert">
      <h1>Unable to load this page</h1>
      <p>Try loading this view again. Your browser draft is unchanged.</p>
      <button className="primary" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
