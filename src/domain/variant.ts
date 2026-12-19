// ------------------------------------------------------------
// Rendering-variant gate (abuse prevention — do not widen casually).
//
// "exact" renders an image indistinguishable from the original
// Make it a Quote bot. /quote can fabricate arbitrary text in anyone's
// name, so exact output from that route could be passed off as real.
// Exact is therefore allowed only when BOTH hold:
// - route is the message context menu (the quoted message exists), and
// - the operator is in the explicitly configured allowlist
// (EXACT_ALLOWED_USER_ID(S); empty by default = exact disabled).
// Everything else renders "standard", which is visibly distinguishable
// (own credit tag, different colors/margins).
// ------------------------------------------------------------

export type QuoteRoute = "slash" | "context";
export type QuoteVariant = "exact" | "standard";

export function selectVariant(
  route: QuoteRoute,
  operatorId: string,
  exactAllowedUserIds: readonly string[],
): QuoteVariant {
  return route === "context" && exactAllowedUserIds.includes(operatorId)
    ? "exact"
    : "standard";
}
