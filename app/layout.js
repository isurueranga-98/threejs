import "./globals.css";

export const metadata = {
  title: "I-95 / New York",
  description: "An interactive three-dimensional study of New York's Interstate 95 corridor.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
