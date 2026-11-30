import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Workspace | Moksha Realty",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
