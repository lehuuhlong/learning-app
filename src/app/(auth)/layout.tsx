import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center justify-between px-4 sm:px-6">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pt-6 pb-16 sm:items-center sm:pt-0">
        <div className="w-full max-w-sm">{children}</div>
      </main>
      <p
        aria-hidden
        lang="ja"
        className="pointer-events-none fixed right-6 bottom-4 hidden text-7xl font-bold text-foreground/[0.04] select-none sm:block"
      >
        継続は力なり
      </p>
    </div>
  );
}
