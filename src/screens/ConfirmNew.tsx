export function ConfirmNew({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <div class="screen">
      <header class="title-top notice">
        <h2>Begin a new journey?</h2>
        <p>The journey you are on will be lost. Paulinus will stand again in the posting yard at Soissons, with the satchel in his hands.</p>
      </header>
      <nav class="actions">
        <button class="btn" onClick={onCancel}>
          Keep my journey
        </button>
        <button class="btn primary" onClick={onConfirm}>
          Begin again
        </button>
      </nav>
    </div>
  );
}
