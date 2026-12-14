import { AuthVisual } from "@/components/auth/auth-visual";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";

/**
 * Split layout: photo panel on the left (a band above the form on small screens), form on the right.
 * DOM order is header, photo, form so that small screens read top to bottom and the photo never
 * sits between the keyboard user and the form.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      {/* At lg+ the header shares the form's column, so the logo and the form keep one left edge. */}
      <header className="flex h-16 items-center justify-between px-4 sm:px-6 lg:col-start-2 lg:mx-auto lg:h-20 lg:w-full lg:max-w-[25rem] lg:px-0">
        <Logo />
        <ThemeToggle />
      </header>
      <div className="px-3 lg:sticky lg:top-0 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:h-dvh lg:p-3">
        <AuthVisual />
      </div>
      <main className="flex flex-1 justify-center px-4 pt-8 pb-16 sm:px-6 sm:pt-12 lg:col-start-2 lg:items-center lg:px-10 lg:pt-0 lg:pb-20">
        <div className="w-full max-w-[25rem]">{children}</div>
      </main>
    </div>
  );
}
