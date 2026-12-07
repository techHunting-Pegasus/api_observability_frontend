import Link from "next/link";
import { MonitorPlay } from "lucide-react";
import { AuthForm } from "@/features/auth/auth-form";

export default function LoginPage() {
  return (
    <>
      {/* The Player Analyzer is public (browser-only), so it is reachable without signing in. */}
      <Link
        href="/player-analyzer"
        className="fixed right-4 top-4 z-10 inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-white px-3.5 text-sm font-medium text-ink shadow-sm hover:bg-canvas"
      >
        <MonitorPlay className="h-4 w-4" /> Player Analyzer
      </Link>
      <AuthForm mode="login" />
    </>
  );
}
