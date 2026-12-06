export default function StateMessage({ variant = "empty", title, children, onRetry, retryLabel = "Thử lại" }) {
  return <div className={`ui-state ui-state--${variant}`} role={variant === "error" ? "alert" : variant === "loading" ? "status" : undefined}>
    <p>{title}</p>{children}
    {variant === "loading" && <div className="ui-skeleton" aria-hidden="true" />}
    {onRetry && <button type="button" className="ui-button ui-button--secondary" onClick={onRetry}>{retryLabel}</button>}
  </div>;
}
