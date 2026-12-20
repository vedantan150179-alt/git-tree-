import Link from "next/link";
import { BuilderBadge } from "@/components/BuilderBadge";

export default function NotFound() {
  return (
    <main className="bg-twilight-stage flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center text-[#faf5ec]">
      <p className="font-serif text-xl italic text-[#f0dba6]">Gift Tree</p>
      <h1 className="mt-3 font-serif text-4xl font-medium tracking-[-0.02em] sm:text-5xl">
        We couldn&apos;t find that tree.
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#b8c4d9]">
        Double-check the link you received, or start a brand-new tree in under a
        minute.
      </p>
      <div className="mt-7 flex items-center gap-3">
        <Link
          href="/create"
          className="inline-flex h-12 items-center justify-center rounded-full bg-[#c24152] px-7 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(194,65,82,0.34)] transition hover:bg-[#a93243]"
        >
          Make a tree
        </Link>
        <Link
          href="/"
          className="inline-flex h-12 items-center justify-center rounded-full border border-[#faf5ec]/20 px-6 text-sm font-medium text-[#faf5ec] transition hover:border-[#dfbe76]/50"
        >
          Back home
        </Link>
      </div>
      <BuilderBadge className="fixed bottom-3 left-4 sm:left-7" />
    </main>
  );
}
