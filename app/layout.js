import "./globals.css";

export const metadata = {
  title: "AI Engineer / Interactive Portfolio",
  description: "A driveable three-dimensional AI engineering portfolio.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
