import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'The Plus One Co.',
  description: 'Premium Companion Introduction Service',
  robots: 'noindex, nofollow',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500;600&family=Inter:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-charcoal min-h-screen">
        {children}
      </body>
    </html>
  )
}
