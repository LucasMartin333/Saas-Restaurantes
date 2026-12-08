import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
      <p className="font-display text-4xl">Esa pantalla no está</p>
      <Link href="/" className="mt-4 text-sm text-lake">Volver al turno</Link>
    </main>
  );
}
