export function SectionHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-6">
      <h2 className="mb-1 text-2xl font-extrabold tracking-tight text-foreground">
        {title}
      </h2>
      {subtitle ? <p className="text-[15px] text-muted">{subtitle}</p> : null}
    </div>
  );
}
