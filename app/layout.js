import "./globals.css";

export const metadata = {
  title: "Isuru Eranga | MLOps Portfolio",
  description: "An interactive 3D portfolio for Isuru Eranga, MLOps Engineer.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
