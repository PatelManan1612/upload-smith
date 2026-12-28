import Link from "next/link";
import { Github, Menu } from "lucide-react";

const navLinks = [
  { name: "Features", href: "/#features" },
  { name: "Providers", href: "/#providers" },
  { name: "Quickstart", href: "/#quickstart" },
  { name: "Compare", href: "/#compare" },
];

export default function Header({ playground = false }: { playground?: boolean }) {
  return (
    <nav aria-label="Main navigation" className="fixed top-0 left-0 right-0 z-50 px-3 sm:px-6">
      <div className="site-header-surface mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-2xl glass px-4 py-3 shadow-2xl shadow-black/50 sm:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 font-display text-xl font-black tracking-tighter hover:opacity-80">
          <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-accent" />
          upload-smith
        </Link>
        {!playground && <div className="hidden items-center gap-6 lg:flex xl:gap-10">
          {navLinks.map(item => <Link key={item.name} href={item.href} className="text-sm font-medium text-text-muted hover:text-white">{item.name}</Link>)}
        </div>}
        <div className="flex items-center gap-3 sm:gap-5">
          <Link href={playground ? "/" : "/playground"} className="whitespace-nowrap text-sm font-bold text-accent hover:text-white">
            {playground ? "Back to home" : "Playground"}
          </Link>
          <Link href="https://github.com/PatelManan1612/upload-smith" target="_blank" rel="noopener noreferrer"
            aria-label="GitHub repository" className="hidden text-text-muted hover:text-white sm:inline-flex">
            <Github size={20} />
          </Link>
          <Link href="https://www.npmjs.com/package/upload-smith" target="_blank" rel="noopener noreferrer"
            className="hidden whitespace-nowrap rounded-xl bg-accent px-5 py-2.5 font-mono text-xs font-bold text-bg hover:opacity-90 sm:inline-flex">
            npm install
          </Link>
          {!playground && <details className="relative lg:hidden">
            <summary className="flex cursor-pointer list-none items-center rounded-lg border border-white/10 p-2 text-white" aria-label="Open navigation menu">
              <Menu size={18} />
            </summary>
            <div className="absolute right-0 top-full mt-2 grid min-w-40 gap-1 rounded-xl border border-white/10 bg-surface p-2 shadow-xl">
              {navLinks.map(item => <Link key={item.name} href={item.href} className="rounded-lg px-3 py-2 text-sm text-text-muted hover:bg-surface-2 hover:text-white">{item.name}</Link>)}
            </div>
          </details>}
        </div>
      </div>
    </nav>
  );
}
