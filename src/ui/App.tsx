import { useState } from 'react';

/** Phase 0 page. The button proves that a bar fixed to the bottom edge takes taps in the Claude app. */
export function App() {
  const [taps, setTaps] = useState(0);

  return (
    <>
      <main>
        <h1>Ottawa: Prime Minister</h1>
        <p>Version 2 opens here. There is no game yet.</p>
        <p>Tap the button at the bottom. If the number goes up, the bottom bar works on this phone.</p>
      </main>
      <footer>
        <button type="button" onClick={() => setTaps((n) => n + 1)}>
          {taps === 0 ? 'Tap to test' : `Working: ${taps} ${taps === 1 ? 'tap' : 'taps'}`}
        </button>
      </footer>
    </>
  );
}
