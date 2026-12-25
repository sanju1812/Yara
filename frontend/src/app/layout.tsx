import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { AuthModal } from "@/components/AuthModal";
import { ToastContainer } from "@/components/Toast";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#1E3A8A",
};

export const metadata: Metadata = {
  title: "Yara — Your First Friend in India",
  description:
    "Set your location, compare instant bike, auto, and cab fares, and track your Yara captain live on the map.",
  icons: {
    icon: [{ url: "/favicon.png?v=2", type: "image/png" }],
    shortcut: ["/favicon.png?v=2"],
    apple: [{ url: "/favicon.png?v=2" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-[#FFFBF2] text-[#1F2937] min-h-screen flex flex-col">
        <AuthProvider>
          <Navbar />
          <main className="flex-1 flex flex-col pb-[72px] md:pb-0">{children}</main>
          <AuthModal />
          <ToastContainer />
        </AuthProvider>
      </body>
    </html>
  );
}
