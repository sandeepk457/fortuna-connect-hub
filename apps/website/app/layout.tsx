import "./styles.css";

export const metadata = {
  title: "PepsiCo · Jaipuria Beverages Demo",
  description:
    "Demonstration product and promotion showcase powered by Fortuna Connect Hub.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}