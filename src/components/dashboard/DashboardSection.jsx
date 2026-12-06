export default function DashboardSection({ title, description, action, className = "", children }) {
  return <section className={`ui-panel ${className}`}>
    <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">{title}</h2>{description && <p className="mt-1 text-sm text-gray-500">{description}</p>}</div>{action && <div className="shrink-0 text-sm text-pink-600">{action}</div>}</div>
    {children}
  </section>;
}
