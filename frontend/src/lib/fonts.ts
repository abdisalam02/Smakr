import localFont from "next/font/local";
import { Anton, Fraunces } from "next/font/google";

export const comico = localFont({
  src: "../fonts/Comico-Regular.otf",
  variable: "--font-comico",
  display: "swap",
  preload: true,
});

export const pally = localFont({
  src: "../../public/fonts/fontshare/Pally-Variable.woff2",
  weight: "400 700",
  variable: "--font-pally",
  display: "swap",
  preload: true,
});

export const clashDisplay = localFont({
  src: "../../public/fonts/fontshare/ClashDisplay-Variable.woff2",
  weight: "200 700",
  variable: "--font-clash-display",
  display: "swap",
  preload: false,
});

export const cabinetGrotesk = localFont({
  src: "../../public/fonts/fontshare/CabinetGrotesk-Variable.woff2",
  weight: "100 900",
  variable: "--font-cabinet-grotesk",
  display: "swap",
  preload: false,
});

export const boska = localFont({
  src: "../../public/fonts/fontshare/Boska-Variable.woff2",
  weight: "200 900",
  variable: "--font-boska",
  display: "swap",
  preload: false,
});

export const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
  display: "swap",
});

export const velvetSerif = Fraunces({
  subsets: ["latin"],
  axes: ["SOFT", "WONK"],
  variable: "--font-velvet-serif",
  display: "swap",
});
