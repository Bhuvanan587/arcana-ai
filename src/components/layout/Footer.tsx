import { Sparkles } from 'lucide-react';

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-line/50">
      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-1.5 px-3 py-3.5 text-[11px] text-muted/80 sm:flex-row sm:items-center sm:justify-between sm:px-5 lg:px-6">
        <p className="flex items-center gap-2">
          <Sparkles className="size-3 text-accent-soft/70" strokeWidth={1.75} aria-hidden="true" />
          <span className="italic text-muted">“Where code changes form.”</span>
        </p>
        <p>Frontend functionality · Day 2 — AI processing ships in a future phase.</p>
      </div>
    </footer>
  );
}
