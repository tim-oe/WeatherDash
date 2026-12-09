"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="card">
      <h2>This page failed</h2>
      <p>{error.message || "Unknown error"}</p>
      <button className="button" type="button" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
