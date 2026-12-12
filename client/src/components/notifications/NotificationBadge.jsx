export default function NotificationBadge({ count = 0 }) {
  if (!count || count <= 0) return null;
  return (
    <span
      aria-label={`${count} unread notifications`}
      className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
