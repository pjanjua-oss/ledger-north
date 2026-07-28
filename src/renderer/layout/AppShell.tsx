import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { TopBar } from './TopBar';
import { StatusBar } from './StatusBar';
import { UpdateBanner } from './UpdateBanner';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-gray-50">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <TopBar />
        <UpdateBanner />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
        <StatusBar />
      </div>
    </div>
  );
}
