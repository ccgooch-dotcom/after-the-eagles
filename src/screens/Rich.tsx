// Shows a paragraph of story text, turning *words* into italics.
export function Rich({ text }: { text: string }) {
  const parts = text.split(/\*([^*]+)\*/);
  return <>{parts.map((p, i) => (i % 2 ? <em>{p}</em> : p))}</>;
}
