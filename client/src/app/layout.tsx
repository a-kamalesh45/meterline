import localFont from "next/font/local";
import { Suspense } from "react";
import Navigation from "@/components/navigation";
import "./globals.css";

const geist = localFont({
  src: "../../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2",
});
const editorial = localFont({
  src: "./fonts/newsreader.woff2",
  variable: "--editorial",
});
export const metadata = {
  title: "Meterline | LLM cost analysis",
  description: "Review and compare monthly workload costs.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={editorial.variable}>
      <body className={geist.className}>
        <Suspense>
          <Navigation />
        </Suspense>
        <main>
          <div className="wrap">{children}</div>
        </main>
      </body>
    </html>
  );
}
