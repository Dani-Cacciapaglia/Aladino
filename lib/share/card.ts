/** "Hai scritto «…»: …" parla a chi regala, non a chi riceve: sul biglietto si toglie. */
export function cardText(pitch: string): string {
  const t = pitch.replace(/^Hai scritto «[^»]*»:\s*/, '')
  return t.charAt(0).toUpperCase() + t.slice(1)
}
