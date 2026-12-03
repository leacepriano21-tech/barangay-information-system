import './globals.css';

export const metadata = {
  title: {
    default: 'Barangay Information System',
    template: '%s · Barangay Information System',
  },
  description: 'Resident, household and certificate records for a barangay.',
};

export const viewport = {
  themeColor: '#10284a',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
