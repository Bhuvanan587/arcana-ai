/** Quiet placeholder shown while Monaco initializes. */
export function EditorLoading() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#0C0C12]">
      <p className="animate-pulse-soft font-mono text-[11px] tracking-wide text-muted/60">
        Initializing editor…
      </p>
    </div>
  );
}
