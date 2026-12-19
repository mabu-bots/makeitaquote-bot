// ------------------------------------------------------------
// Delete-button component (discord.js adapter for domain/quote-delete).
// ------------------------------------------------------------
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import { MESSAGES } from "../domain/messages.js";
import { buildQuoteDeleteCustomId } from "../domain/quote-delete.js";

export function buildQuoteDeleteRow(
  quotedUserId: string,
  requesterId: string,
): ActionRowBuilder<ButtonBuilder> {
  const button = new ButtonBuilder()
    .setCustomId(buildQuoteDeleteCustomId(quotedUserId, requesterId))
    .setLabel(MESSAGES.deleteLabel)
    .setEmoji("🗑️")
    .setStyle(ButtonStyle.Danger);
  return new ActionRowBuilder<ButtonBuilder>().addComponents(button);
}
