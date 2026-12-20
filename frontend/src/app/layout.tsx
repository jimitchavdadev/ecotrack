import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "EcoTrack — Organisational Carbon Accounting",
  description: "Auditable Scope 1, 2, 3 GHG inventory and reduction scenario modeling",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#0b1110", color: "#ebf4f1", fontFamily: "system-ui, sans-serif" }}>
        {children}
      </body>
    </html>
  );
}
