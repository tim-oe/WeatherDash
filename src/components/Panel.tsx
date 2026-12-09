export function PanelFallback({ label }: { label: string }) {
  return (
    <div className="skeleton" role="status">
      <span className="when">{label}</span>
    </div>
  );
}

export function DataNote({ title, detail }: { title: string; detail: string }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <p>{detail}</p>
    </section>
  );
}
