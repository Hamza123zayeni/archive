import Link from "next/link";
import PassportBadge from "@/src/features/passport/PassportBadge";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 text-center">
      <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">
        HUMANITY 2046
      </h1>
      <Link
        href="/musee"
        className="rounded-full bg-accent px-8 py-3 font-display font-semibold text-bg transition-colors hover:bg-accent/80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      >
        Entrer dans le musée
      </Link>
      <PassportBadge />
    </main>
  );
}
