import type { PublicReport } from "../schemas/report.schema.js";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format;
const escapeHtml = (s: string) =>
    s
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");

export function reportEmail(report: PublicReport, url: string) {
    const plan = report.combined.technical;
    const savings = money(plan.monthlySavings);
    const rows = [
        ["Current monthly spend", money(report.baseline.monthlyCost)],
        ["Optimized monthly spend", money(plan.monthlyCost)],
        ["Estimated annual savings", money(plan.annualSavings)],
        ["Cost reduction", plan.savingsPercentage.toFixed(2) + "%"],
    ];
    const note =
        "Estimates use your saved workload and pricing assumptions. Actual costs may vary. Hypothetical commitment discounts are excluded.";
    const subject = "Your Meterline cost report";
    const text = [
        "Meterline",
        "Estimated monthly savings: " + savings,
        ...rows.map((row) => row.join(": ")),
        "View Report: " + url,
        note,
        "Anyone with the link can view this summary.",
    ].join("\n\n");
    const html = `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#f6f5ef;color:#102e2b;font:16px Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f5ef"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:white;text-align:left">
<tr><td style="background:#102e2b;padding:28px;color:white">
<div style="font:30px Georgia,serif">Meterline</div><p style="margin:28px 0 6px">Estimated monthly savings</p>
<strong style="font-size:38px;color:#a8e6cf">${savings}</strong></td></tr>
<tr><td style="padding:24px"><table width="100%" cellspacing="0" cellpadding="0">
${rows
    .map(
        ([label, value]) =>
            `<tr><th align="left" style="padding:12px 4px 12px 0;border-bottom:1px solid #dde4df;font-weight:normal">${label}</th><td align="right" style="border-bottom:1px solid #dde4df"><strong>${value}</strong></td></tr>`,
    )
    .join("")}
</table><p style="margin:28px 0"><a href="${escapeHtml(
        url,
    )}" style="display:inline-block;background:#087563;color:white;text-decoration:none;font-weight:bold;border:14px solid #087563;border-radius:6px">View Report</a></p>
<p style="font-size:14px;line-height:1.6;color:#52645f">${note} Anyone with the link can view this summary.</p>
</td></tr></table></td></tr></table></body></html>`;
    return { html, text, subject };
}
