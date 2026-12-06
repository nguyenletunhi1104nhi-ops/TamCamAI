export default function SectionHeader({ title, description, action, icon, as: Heading = "h2" }) {
  return <div className="ui-section-header">
    {icon && <span className="ui-section-header__icon" aria-hidden="true">{icon}</span>}
    <div className="ui-section-header__text"><Heading>{title}</Heading>{description && <p>{description}</p>}</div>
    {action && <div className="ui-section-header__action">{action}</div>}
  </div>;
}
