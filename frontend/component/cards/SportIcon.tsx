/** Small sport glyph, sized to sit next to sidebar/filter labels. */
const GLYPHS: Record<string, string> = {
  soccer: "⚽",
  basketball: "🏀",
  football: "🏈",
  hockey: "🏒",
};

export function SportIcon({ sport }: { sport: string }) {
  return (
    <span aria-hidden className="inline-flex w-[18px] justify-center text-sm leading-none grayscale-[30%]">
      {GLYPHS[sport] ?? "🏆"}
    </span>
  );
}
