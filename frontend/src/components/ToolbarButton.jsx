export function ToolbarButton({ label, active = false, disabled = false, children, onClick }) {
  return (
    <button
      className={`toolbar-button ${active ? "active" : ""}`}
      title={label}
      onClick={onClick}
      disabled={disabled}
      type="button"
    >
      {children}
    </button>
  );
}
