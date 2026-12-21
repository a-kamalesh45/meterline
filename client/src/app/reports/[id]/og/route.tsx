import { ImageResponse } from "next/og";
import { getPublicReport } from "@/services/public-report";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
}).format;
function money(value: number) {
  return value < 1e10 ? usd(value) : "$" + value.toExponential(3);
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  let report;
  try {
    report = await getPublicReport(id);
  } catch {
    // The API is temporarily unreachable: serve the generic, uncached card.
    report = undefined;
  }
  // Invalid or unknown IDs are not reports and have no preview image.
  if (report === null)
    return new Response("Not found", {
      status: 404,
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
    });
  const plan = report?.combined.technical;
  const title = plan ? money(plan.annualSavings) : "Meterline";
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          background: "#112e2b",
          color: "#f5f2e9",
          padding: "58px 76px",
        }}
      >
        <svg
          width="560"
          height="480"
          viewBox="0 0 560 480"
          style={{ position: "absolute", right: 0, top: 0 }}
        >
          {Array.from({ length: 25 }, (_, i) => (
            <path
              key={i}
              fill="none"
              stroke="#287466"
              strokeWidth="1.6"
              d={`M ${130 + i * 13} -10 C ${500 + i * 9} 175 ${
                40 + i * 17
              } 210 580 ${400 - i * 8}`}
            />
          ))}
        </svg>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontSize: 39,
            letterSpacing: -1,
          }}
        >
          <svg width="54" height="46" viewBox="0 0 36 36">
            <circle
              cx="18"
              cy="18"
              r="16"
              fill="none"
              stroke="#a8e6cf"
              strokeWidth="2"
            />
            <path d="M8 27 L15 15 L28 8 L21 21 Z" fill="#a8e6cf" />
          </svg>{" "}
          Meterline
        </div>
        <div style={{ display: "flex", marginTop: 78, fontSize: 30 }}>
          {plan ? "Estimated annual savings" : "LLM cost optimization"}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: title.length > 14 ? 90 : 116,
            fontWeight: 700,
            color: "#a8e6cf",
            letterSpacing: -4,
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: "flex",
            borderTop: "1px solid #508177",
            paddingTop: 32,
            marginTop: "auto",
          }}
        >
          {report && plan
            ? [
                ["Cost reduction", plan.savingsPercentage.toFixed(2) + "%"],
                ["Current monthly cost", money(report.baseline.monthlyCost)],
                ["Optimized monthly cost", money(plan.monthlyCost)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  style={{
                    display: "flex",
                    width: "33%",
                    flexDirection: "column",
                  }}
                >
                  <div
                    style={{ display: "flex", fontSize: 23, color: "#b6d5c9" }}
                  >
                    {label}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      fontSize: value.length > 12 ? 31 : 40,
                      marginTop: 10,
                    }}
                  >
                    {value}
                  </div>
                </div>
              ))
            : "LLM cost analysis"}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": report ? "public, max-age=3600" : "no-store",
        "X-Robots-Tag": "noindex",
      },
    },
  );
}
