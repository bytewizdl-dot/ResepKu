import type { Metadata } from "next";
import { Montserrat, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import ClientBody from "./ClientBody";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Toaster } from "@/components/ui/sonner";

const montserrat = Montserrat({
    variable: "--font-display",
    subsets: ["latin"],
    weight: ["700", "800", "900"],
});

const sourceSans = Source_Sans_3({
    variable: "--font-body",
    subsets: ["latin"],
    weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
    title: "Resepku — Resep Praktis & Hemat Anak Kos",
    description:
        "Kumpulan resep masakan anak kos yang cepat, murah, dan mudah diikuti. Tanpa iklan dan langsung ke inti memasak.",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="id" className={`${montserrat.variable} ${sourceSans.variable}`}>
            <body suppressHydrationWarning className="min-h-screen bg-background font-sans text-foreground antialiased">
                <ClientBody>
                    <AuthProvider>
                        <div className="flex min-h-screen flex-col">
                            <Navbar />
                            <main className="flex-1">{children}</main>
                            <Footer />
                        </div>
                        <Toaster richColors position="top-right" />
                    </AuthProvider>
                </ClientBody>
            </body>
        </html>
    );
}
