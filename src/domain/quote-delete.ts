// ------------------------------------------------------------
// Delete-button authorization (pure logic). The customId embeds both
// user IDs, so the check works statelessly across restarts. Only the
// quoted person and the creator may delete a generated image — the
// person whose words were fabricated can always take it down.
// ------------------------------------------------------------

export const QUOTE_DELETE_CUSTOM_ID_PREFIX = "quote-delete";

const SNOWFLAKE_PATTERN = /^\d{17,20}$/;

export interface QuoteDeleteIds {
  quotedUserId: string;
  requesterId: string;
}

export function buildQuoteDeleteCustomId(
  quotedUserId: string,
  requesterId: string,
): string {
  return `${QUOTE_DELETE_CUSTOM_ID_PREFIX}:${quotedUserId}:${requesterId}`;
}

export function parseQuoteDeleteCustomId(
  customId: string,
): QuoteDeleteIds | null {
  const parts = customId.split(":");
  if (parts.length !== 3 || parts[0] !== QUOTE_DELETE_CUSTOM_ID_PREFIX) {
    return null;
  }
  const [, quotedUserId, requesterId] = parts;
  if (
    !SNOWFLAKE_PATTERN.test(quotedUserId) ||
    !SNOWFLAKE_PATTERN.test(requesterId)
  ) {
    return null;
  }
  return { quotedUserId, requesterId };
}

export function canDeleteQuote(
  clickerId: string,
  ids: QuoteDeleteIds,
): boolean {
  return clickerId === ids.quotedUserId || clickerId === ids.requesterId;
}
