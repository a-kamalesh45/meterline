export function Title({
  name,
  sample = true,
  eyebrow,
  children,
}: {
  name: string;
  sample?: boolean;
  eyebrow?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="title">
      <div>
        {(eyebrow || sample) && <small>{eyebrow ?? "Sample portfolio"}</small>}
        <h1>{name}</h1>
      </div>
      {children}
    </div>
  );
}
