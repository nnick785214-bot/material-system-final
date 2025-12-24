import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '素材管理系統',
  description: '防止素材重複使用的智慧管理平台',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-TW">
      <body className="min-h-screen bg-gray-50">
        {children}
      </body>
    </html>
  )
}
