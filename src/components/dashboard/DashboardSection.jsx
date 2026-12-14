import SectionHeader from "../ui/SectionHeader";
export default function DashboardSection({ title, description, action, className = "", children }) {
  return <section className={`ui-panel dashboard-panel ${className}`}>
    <SectionHeader title={title} description={description} action={action} />
    {children}
  </section>;
}
