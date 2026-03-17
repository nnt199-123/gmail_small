import type { ReactNode } from "react";

type AppLayoutProps = {
  left: ReactNode;
  center: ReactNode;
  right: ReactNode;
  header: ReactNode;
};

export function AppLayout({ left, center, right, header }: AppLayoutProps) {
  return (
    <div className="app-shell">
      <div className="app-shell__backdrop" />
      <header className="app-header">{header}</header>
      <main className="app-main">
        <aside className="panel left">{left}</aside>
        <section className="panel center">{center}</section>
        <section className="panel right">{right}</section>
      </main>
    </div>
  );
}
