import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <section className="w-full max-w-lg rounded-[32px] border border-white/12 bg-white/10 p-8 text-center shadow-glass backdrop-blur-xl">
        <p className="text-xs uppercase tracking-[0.35em] text-white/50">Cakey</p>
        <h1 className="mt-3 font-display text-4xl text-white">Wish not found</h1>
        <p className="mt-3 text-sm leading-6 text-white/70">
          The shared gift is unavailable or has not been published yet.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full border border-white/15 bg-white/10 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/16"
        >
          Return to studio
        </Link>
      </section>
    </main>
  );
}