import "./globals.css";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { CallProvider } from "@/components/chat/CallProvider";

export const metadata = {
  title: "Chatzio",
  description: "Stay close, share more, beautifully connected.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Geist&display=swap"
        />
      </head>
      <body className="font-geist antialiased" suppressHydrationWarning>
        <ThemeProvider>
          <CallProvider>
            {children}
            <Toaster />
          </CallProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
