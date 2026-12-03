'use client';

// Last-resort screen. A corrupted local demo save is the most likely cause, so it can be cleared from here.
export default function Error({ reset }: { error: Error; reset: () => void }) {
 const resetDemo = () => {
  try { localStorage.removeItem('scratchr-demo-v1'); localStorage.removeItem('scratchr-draft-v1'); } catch { /* storage unavailable */ }
  window.location.assign('/');
 };
 return <main className="page-container"><div className="empty" role="alert">
  <h1>Something went wrong.</h1>
  <p>Try again. If this page keeps appearing, reset the demo saved in this browser. Demo cards and drafts stored here will be removed; nothing on any blockchain is affected.</p>
  <div className="error-actions"><button className="primary" onClick={reset}>Try again</button><button className="secondary" onClick={resetDemo}>Reset demo data</button></div>
 </div></main>;
}
