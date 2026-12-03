export default function Card({ as: Element = "section", className = "", children, ...props }) {
  return <Element className={`ui-panel ${className}`} {...props}>{children}</Element>;
}
