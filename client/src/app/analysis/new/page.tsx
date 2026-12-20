import { Suspense } from "react";
import { Title } from "@/components/title";
import Workloads from "@/components/workloads";
export default function Page() {
  return (
    <>
      <Title name="New analysis" sample={false} />
      <Suspense fallback={<p>Loading workloads…</p>}>
        <Workloads />
      </Suspense>
    </>
  );
}
