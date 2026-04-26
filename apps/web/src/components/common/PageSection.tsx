export function PageSection({
  title,
  children,
  extra,
  description,
}: {
  title: string;
  children: React.ReactNode;
  extra?: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <section className="panel stack">
      <div className="section-head">
        <div>
          <h2 className="section-title">{title}</h2>
          {description ? <div className="section-description">{description}</div> : null}
        </div>
        {extra}
      </div>
      {children}
    </section>
  );
}
