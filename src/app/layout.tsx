import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "OUR AWARDS",
  description: "한 해를 함께 돌아보고, 서로에게 박수를 보내는 시간.",
};
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="ko"><body>{children}</body></html>;
}
