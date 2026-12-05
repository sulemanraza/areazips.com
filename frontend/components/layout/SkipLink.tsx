/** First focusable element: jumps keyboard users past the header to <main id="main">. */
export function SkipLink() {
  return (
    <a className="skip" href="#main">
      Skip to content
    </a>
  );
}
