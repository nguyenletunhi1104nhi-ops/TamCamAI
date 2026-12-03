import { Link } from "react-router-dom";

export default function Button({ to, variant = "primary", iconOnly = false, className = "", children, type = "button", ...props }) {
  const Element = to ? Link : "button";
  return <Element {...(to ? { to } : { type })}
    className={`ui-button ui-button--${variant} ${iconOnly ? "ui-button--icon" : ""} ${className}`} {...props}>{children}</Element>;
}
