import './globals.css';

export const metadata = {
  title: 'Job Hunter Agent for Naomie',
  description: 'Premium glassmorphism dashboard powered by autonomous grading agents to organize jobs, generate cover letters, and send emails.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
      </head>
      <body>{children}</body>
    </html>
  );
}
