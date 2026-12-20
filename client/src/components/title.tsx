import Link from "next/link";
import { Plus } from "lucide-react";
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
        {sample && <small>Sample data</small>}
        <h1>{name}</h1>
      </div>
      {children ??
        (sample && (
          <Link className="primary" href="/analysis/new">
            <Plus size={18} />
            New analysis
          </Link>
        ))}
    </div>
  );
}
