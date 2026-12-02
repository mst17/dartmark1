import Link from "next/link";

export default function NotFound() {
  return (
    <main>
      <h1>Pagina nu a fost găsită</h1>
      <p>Pagina sau lucrarea solicitată nu a fost găsită.</p>
      <Link href="/">Înapoi la catalog</Link>
    </main>
  );
}
