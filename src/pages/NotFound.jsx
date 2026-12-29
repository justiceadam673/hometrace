import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="on-brand relative grid min-h-[calc(100svh-4.5rem)] place-items-center overflow-hidden bg-brand p-6 text-center text-white">
      <title>Page not found | HomeTrace</title>
      <img src="/brand/dusk-trace.webp" alt="" className="absolute bottom-0 w-full max-w-4xl opacity-25" />
      <div className="relative">
        <h1 className="h-display">We couldn't trace that page</h1>
        <p className="mt-4 mb-8 text-lg text-white/90">The address may be wrong, or the page has moved.</p>
        <Link to="/explore" className="btn btn-sun">Explore homes</Link>
      </div>
    </section>
  );
}
