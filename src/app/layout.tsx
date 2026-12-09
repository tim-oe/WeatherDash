import type { Metadata, Viewport } from "next";

import { LiveRefresh } from "@/components/LiveRefresh";
import { Nav } from "@/components/Nav";
import { ServiceWorker } from "@/components/ServiceWorker";

import "./globals.css";

export const metadata: Metadata = {
  title: { default: "WeatherDash", template: "%s · WeatherDash" },
  description: "Current conditions, rainfall, camera, and timelapse from the weather station.",
  applicationName: "WeatherDash",
  appleWebApp: { capable: true, title: "WeatherDash", statusBarStyle: "black-translucent" },
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#10161c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <header className="topbar">
            <h1 className="brand">
              Weather<span>Dash</span>
            </h1>
            <p>Station clock</p>
          </header>
          <div className="frame">
            <Nav />
            <main className="main">{children}</main>
          </div>
        </div>
        <LiveRefresh />
        <ServiceWorker />
      </body>
    </html>
  );
}
