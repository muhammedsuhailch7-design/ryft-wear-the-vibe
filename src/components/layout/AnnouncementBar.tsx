export function AnnouncementBar() {
  return (
    <div className="bg-secondary text-highlight">
      <p className="container-page flex h-9 items-center justify-center gap-2 text-center text-[11px] font-semibold uppercase tracking-[0.14em] sm:text-xs">
        <span>Free shipping across India on orders above ₹999</span>
        <span aria-hidden className="hidden opacity-60 sm:inline">|</span>
        <span className="hidden font-display-italic text-sm tracking-wide sm:inline">Wear the Vibe</span>
      </p>
    </div>
  );
}
