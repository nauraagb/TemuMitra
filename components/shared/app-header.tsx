import Link from "next/link";
import { SignOutButton } from "@/components/auth/sign-out-button";

type Props = {
  active?: "dashboard" | "projects" | "institutions" | "favorites";
  showSignOut?: boolean;
};

export default function AppHeader({ active, showSignOut = true }: Props) {
  const linkClass = (isActive: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? "bg-neutral-100 text-neutral-900 font-semibold"
        : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
    }`;

  return (
    <header className="border-b border-neutral-200 bg-white sticky top-0 z-10">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 sm:px-8 py-3.5">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-sm font-bold text-white shadow-xs">
            TM
          </span>
          <span className="text-lg font-bold tracking-tight text-neutral-900">
            Temu<span className="text-red-600">Mitra</span>
          </span>
        </Link>

        <nav
          aria-label="Navigasi Utama"
          className="flex flex-wrap items-center gap-1.5"
        >
          <Link href="/dashboard" className={linkClass(active === "dashboard")}>
            Dashboard
          </Link>
          <Link href="/projects" className={linkClass(active === "projects")}>
            Proyek
          </Link>
          <Link
            href="/institutions"
            className={linkClass(active === "institutions")}
          >
            Institusi
          </Link>
          <Link href="/favorites" className={linkClass(active === "favorites")}>
            Favorit
          </Link>
          {showSignOut && (
            <div className="ml-2">
              <SignOutButton />
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
