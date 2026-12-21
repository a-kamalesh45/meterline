export function Title({
  name,
  sample = true,
  children,
}: {
  name: string;
  sample?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="title">
      <div>
        {sample && <small>Sample portfolio</small>}
        <h1>{name}</h1>
      </div>
      {children}
    </div>
  );
}
