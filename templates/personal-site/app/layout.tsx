import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Inter, Geist_Mono, Nunito, Space_Grotesk, Instrument_Serif, Lora, Fraunces, Bricolage_Grotesque, Space_Mono, Playfair_Display, DM_Sans, Sora, IBM_Plex_Mono, Newsreader, Ubuntu_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { SiteChrome } from "@/components/site-chrome";
import { IgGradientDefs } from "@/components/brand/ig-gradient";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

// Chopsticks' rounded, friendly face — used only inside its brand panel
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  display: "swap",
});

// Extra faces for the font switcher only. preload:false so they cost nothing
// until a visitor actually cycles to them.
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

// A soft, expressive old-style serif.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

// A characterful modern grotesque / display sans.
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

// A retro fixed-width face — a distinct counterpoint to the clean Geist Mono.
const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
});

// A high-contrast display serif.
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

// A clean low-contrast geometric sans.
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

// A modern geometric sans with squared terminals.
const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

// A crisp third monospace, distinct from Geist and Space Mono.
const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  preload: false,
});

// A refined reading serif built for text.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const ubuntuMono = Ubuntu_Mono({
  variable: "--font-ubuntu-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  // Simple, bare tab titles — no site-name suffix. Home is "Samuel"; each route
  // sets its own plain title (template is just the page title, unchanged).
  title: {
    default: "Samuel",
    template: "%s",
  },
  description:
    "Samuel's personal site. Startups, tools, and open source, shipped in the open.",
  openGraph: {
    title: "Samuel · samhc.us",
    description:
      "Samuel's personal site. Startups, tools, and open source, shipped in the open.",
    type: "website",
    siteName: "samhc.us",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} ${nunito.variable} ${spaceGrotesk.variable} ${instrumentSerif.variable} ${lora.variable} ${fraunces.variable} ${bricolage.variable} ${spaceMono.variable} ${playfair.variable} ${dmSans.variable} ${sora.variable} ${ibmPlexMono.variable} ${newsreader.variable} ${ubuntuMono.variable} antialiased`}
      // A copy of Inter the font switcher never touches, so .mh-base subtrees
      // (the components panel) stay on Inter no matter the site-wide font.
      style={{ "--font-inter-locked": inter.style.fontFamily } as CSSProperties}
      suppressHydrationWarning
    >
      <body className="min-h-[100dvh] text-foreground">
        <ThemeProvider attribute="class" defaultTheme="light">
          <TooltipProvider>
            <IgGradientDefs />
            <SiteChrome>{children}</SiteChrome>
            <Toaster position="top-center" />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
