export function NotYet({ onBack }: { onBack: () => void }) {
  return (
    <div class="screen">
      <header class="title-top notice">
        <p class="eyebrow">Soissons</p>
        <h2>The road is not yet open</h2>
        <p>
          In the next stage of building, Paulinus will set out from Soissons with four days’ bread, three coins,
          and a satchel of letters.
        </p>
        <p class="small">Milestone 0 · the road exists</p>
      </header>

      <nav class="actions">
        <button class="btn" onClick={onBack}>
          Back
        </button>
      </nav>
    </div>
  );
}
