export function Status({ loading, error, empty, children }) {
  if (loading) return <p className="status">Loading…</p>;
  if (error) return <p className="status error" role="alert">{error}</p>;
  if (empty) return <p className="status">{empty}</p>;
  return children;
}

export function Notice({ kind, children }) {
  if (!children) return null;
  return (
    <p className={`notice ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </p>
  );
}
