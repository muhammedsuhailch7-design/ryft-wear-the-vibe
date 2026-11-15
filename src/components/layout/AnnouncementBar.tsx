import { Link } from "@tanstack/react-router";
import { useShop } from "@/store/shop";

export function AnnouncementBar() {
  const announcement = useShop((s) => s.announcement);

  if (!announcement?.enabled) return null;

  const content = (
    <div className="bg-secondary text-highlight transition-colors">
      <p className="container-page flex h-9 items-center justify-center gap-2 text-center text-[11px] font-semibold uppercase tracking-[0.14em] sm:text-xs">
        <span>{announcement.text}</span>
      </p>
    </div>
  );

  if (announcement.link) {
    return (
      <Link to={announcement.link} className="block transition-opacity hover:opacity-95">
        {content}
      </Link>
    );
  }

  return content;
}
