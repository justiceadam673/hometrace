export default function ErrorPage() {
  return (
    <main className="on-brand grid min-h-svh place-items-center bg-brand p-6 text-center text-white">
      <div>
        <h1 className="h-section">Something went wrong</h1>
        <p className="mt-3 mb-7 text-white/90">The page didn't load. Check your connection and try again.</p>
        <button className="btn btn-sun" onClick={() => location.reload()}>Try again</button>{" "}
        <a className="btn btn-ghost" href="/">Go home</a>
      </div>
    </main>
  );
}
