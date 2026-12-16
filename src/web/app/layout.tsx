import "./style.css";
import "./collect.css";
export const metadata = { title: "ゆびさきふぃっと" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
