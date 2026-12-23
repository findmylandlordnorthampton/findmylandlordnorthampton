import { Work_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "../components/ThemeProvider";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";

// Variable names are role-based (body/display), not font names, so swapping a font
// only touches this file. globals.css maps them to font-sans / font-heading.
const display = IBM_Plex_Mono({
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
  subsets: ["latin"],
});

const body = Work_Sans({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata = {
  title: "Find My Landlord Northampton",
  description: "Look up who owns a rental property in Northampton, MA — including the people behind LLCs — and what else they own.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          {/* First tab stop: jumps past the header to the page's <main id="main"> */}
          <a href="#main" className="skip-link bg-surface-raised border-2 border-line-strong px-4 py-2 font-sans text-sm font-bold text-ink-heading underline underline-offset-4">
            Skip to content
          </a>
          <SiteHeader />
          {children}
          <SiteFooter />
        </ThemeProvider>
      </body>
    </html>
  );
}
