import { Settings } from 'lucide-react';

interface HeaderProps {
  onOpenSettings: () => void;
}

/** Original geometric ARCANA mark: a faceted "A" inside a violet prism. */
function ArcanaMark() {
  return (
    <svg viewBox="0 0 32 32" className="size-6" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient
          id="arcana-mark-gradient"
          x1="4"
          y1="2"
          x2="28"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#A78BFA" />
          <stop offset="0.55" stopColor="#8B5CF6" />
          <stop offset="1" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <rect
        x="6.5"
        y="6.5"
        width="19"
        height="19"
        rx="5.5"
        transform="rotate(45 16 16)"
        fill="none"
        stroke="url(#arcana-mark-gradient)"
        strokeWidth="1.6"
      />
      <path
        d="M11.5 22.5 L16 9.5 L20.5 22.5"
        fill="none"
        stroke="#F4F4F8"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.6 17.8 H18.4"
        stroke="url(#arcana-mark-gradient)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="16" cy="9.5" r="1.3" fill="#A78BFA" />
    </svg>
  );
}

export function Header({ onOpenSettings }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/60 bg-canvas/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[1680px] items-center gap-3 px-3 sm:px-5 lg:px-6">
        <a
          href="/"
          className="group flex items-center gap-2.5 rounded-lg"
          aria-label="ARCANA home"
        >
          <span className="relative flex size-9 items-center justify-center">
            <span
              className="absolute inset-1 rounded-lg bg-accent/20 blur-md transition-colors duration-300 group-hover:bg-accent/30"
              aria-hidden="true"
            />
            <span className="relative flex size-9 items-center justify-center rounded-lg border border-line/80 bg-elevated/60">
              <ArcanaMark />
            </span>
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[15px] font-semibold tracking-[0.24em] text-ink">ARCANA</span>
            <span className="mt-1 hidden text-[10px] font-medium uppercase tracking-[0.18em] text-muted sm:block">
              AI Code Intelligence
            </span>
          </span>
        </a>

        <div className="ml-auto flex items-center gap-2 sm:gap-2.5">
          <span
            className="relative flex size-2 md:hidden"
            title="Workspace Ready"
            aria-label="Workspace Ready"
          >
            <span
              className="absolute inline-flex size-full animate-pulse-soft rounded-full bg-success/70 motion-reduce:animate-none"
              aria-hidden="true"
            />
            <span className="relative inline-flex size-2 rounded-full bg-success" />
          </span>
          <span
            className="hidden items-center gap-2 rounded-full border border-line/60 bg-elevated/30 py-1 pl-2 pr-2.5 md:inline-flex"
            title="Workspace Ready"
          >
            <span className="relative flex size-1.5" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-pulse-soft rounded-full bg-success/70 motion-reduce:animate-none" />
              <span className="relative inline-flex size-1.5 rounded-full bg-success" />
            </span>
            <span className="text-[11px] font-medium text-muted">Workspace Ready</span>
          </span>
          <span className="hidden rounded-md border border-line/70 bg-elevated/40 px-2 py-1 font-mono text-[10px] font-medium tracking-wide text-muted sm:inline-flex">
            v1.0
          </span>
          <button
            type="button"
            onClick={onOpenSettings}
            className="icon-btn"
            aria-label="Open settings"
            aria-keyshortcuts="Control+Comma Meta+Comma"
            title="Settings (⌘/Ctrl + ,)"
          >
            <Settings className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
