interface Props {
  title: string;
  statuses: Record<string, string>;
  status: string;
  onStatus: (status: string) => void;
}

export default function QueueToolbar({
  title,
  statuses,
  status,
  onStatus,
}: Props) {
  return (
    <nav
      aria-label={title}
      className="flex gap-4 overflow-x-auto border-b px-4 sm:px-6"
    >
      {Object.entries(statuses).map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-pressed={status === key}
          onClick={() => onStatus(key)}
          className={`shrink-0 border-b-2 px-1 py-3 text-sm font-medium ${status === key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}
