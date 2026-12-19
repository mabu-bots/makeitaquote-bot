// ----------------------------------------------------------
// Command definitions and registration (discord.js adapter).
// ----------------------------------------------------------
import {
  ApplicationCommandType,
  ContextMenuCommandBuilder,
  REST,
  Routes,
  SlashCommandBuilder,
  type RESTPostAPIApplicationCommandsJSONBody,
} from "discord.js";
import { MAX_QUOTE_TEXT_LENGTH } from "../domain/guard.js";
import { MESSAGES } from "../domain/messages.js";

export const QUOTE_MESSAGE_COMMAND = "Make it a Quote";
export const QUOTE_SLASH_COMMAND = "quote";

export function buildCommands(): RESTPostAPIApplicationCommandsJSONBody[] {
  const context = new ContextMenuCommandBuilder()
    .setName(QUOTE_MESSAGE_COMMAND)
    .setType(ApplicationCommandType.Message);

  const slash = new SlashCommandBuilder()
    .setName(QUOTE_SLASH_COMMAND)
    .setDescription(MESSAGES.slashDescription)
    .addUserOption((o) =>
      o
        .setName("user")
        .setDescription(MESSAGES.userOptionDescription)
        .setRequired(true),
    )
    .addStringOption((o) =>
      o
        .setName("text")
        .setDescription(MESSAGES.textOptionDescription(MAX_QUOTE_TEXT_LENGTH))
        .setRequired(true)
        .setMaxLength(MAX_QUOTE_TEXT_LENGTH),
    );

  return [context.toJSON(), slash.toJSON()];
}

// ------------------------------------------------------------
// Register commands: guild-scoped when guildId is set, else global.
// ------------------------------------------------------------
export async function registerCommands(
  token: string,
  clientId: string,
  guildId: string | null,
): Promise<void> {
  const rest = new REST({ version: "10" }).setToken(token);
  const body = buildCommands();
  if (guildId) {
    await rest.put(Routes.applicationGuildCommands(clientId, guildId), {
      body,
    });
  } else {
    await rest.put(Routes.applicationCommands(clientId), { body });
  }
}
