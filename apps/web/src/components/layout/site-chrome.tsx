"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ChatWindow } from "@/components/chat/chat-window";
import { LumiAssistantProvider } from "@/components/lumi/lumi-guide";

export function SiteChrome({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  // Admin login should have a standalone layout.
  const isAdminLogin = pathname === "/admin/login";

  if (isAdminLogin) {
    return <main className="flex-1">{children}</main>;
  }

  return (
    <>
      <Suspense
        fallback={
          <div className="h-16 sm:h-18 border-b border-[#bae6fd]/80 bg-white" />
        }
      >
        <Navbar />
      </Suspense>

      <LumiAssistantProvider>
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 outline-none"
        >
          {children}
        </main>
      </LumiAssistantProvider>

      <Footer />
      <ChatWindow />
    </>
  );
}