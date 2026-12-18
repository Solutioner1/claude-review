import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Claude Review — AI Code Review for GitHub',
  description: 'Code review for teams that don\'t have a senior dev. Catches bugs, security issues, and performance problems on every PR. $35/mo. 2-minute install.',
  keywords: ['code review', 'AI', 'GitHub', 'GitHub Action', 'Claude', 'security', 'bugs', 'performance'],
  authors: [{ name: 'Claude Review' }],
  creator: 'Claude Review',
  publisher: 'Claude Review',
  robots: 'index, follow',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://claudereview.dev',
    title: 'Claude Review — AI Code Review for GitHub',
    description: 'Code review for teams that don\'t have a senior dev. Catches bugs, security issues, and performance problems on every PR.',
    siteName: 'Claude Review',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Claude Review - AI Code Review',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Claude Review — AI Code Review for GitHub',
    description: 'Code review for teams that don\'t have a senior dev. Catches bugs, security issues, and performance problems on every PR.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon-16x16.png',
    apple: '/apple-touch-icon.png',
  },
  manifest: '/site.webmanifest',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-sans antialiased">
        {children}
      </body>
    </html>
  )
}