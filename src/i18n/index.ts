import ru from "./ru.json" with { type: "json" };
import uz from "./uz.json" with { type: "json" };

export type Lang = "uz" | "ru";

// Typing ru as `typeof uz` makes TypeScript report a key that is missing in ru.json.
export const messages: Record<Lang, typeof uz> = { uz, ru };
