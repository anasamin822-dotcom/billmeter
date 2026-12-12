import Link from "next/link";

export default function ReportNotFound() {
  return (
    <main id="main-content" className="mx-auto w-full max-w-2xl px-5 py-24">
      <h1 className="text-3xl font-semibold">That audit is not here.</h1>
      <p className="mt-3 text-[var(--muted)]">
        The link may be mistyped, or the audit was never saved. Nothing else lives at this address.
      </p>
      <Link href="/" className="btn btn-primary mt-8 inline-flex">
        Run an audit
      </Link>
    </main>
  );
}
