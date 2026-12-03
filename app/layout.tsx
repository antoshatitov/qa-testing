import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'QA Academy — Python и Backend',
  description: 'Самостоятельный курс QA. Ручное тестирование, HTTP, SQL и автоматизация на Python с учебным стендом и экзаменом.',
  icons: {icon: '/qa-mark.svg'},
};

export default function RootLayout({children}: {children: ReactNode}) {
  return <html lang="ru"><body>{children}</body></html>;
}
