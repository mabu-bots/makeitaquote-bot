// ------------------------------------------------------------
// Bot wiring (discord.js adapter). Two entry points — message context
// menu "Make it a Quote" (real message) and /quote (arbitrary text) —
// both reply with a 1200x630 quote image plus a delete button usable
// only by the quoted person and the creator. No privileged intents.
// ------------------------------------------------------------
import {
  AttachmentBuilder,
  Client,
  Events,
  GatewayIntentBits,
  MessageFlags,
  type ButtonInteraction,
  type ChatInputCommandInteraction,
  type MessageContextMenuCommandInteraction,
  type User,
} from "discord.js";
import type { Config } from "../config/config.js";
import {
  CooldownTracker,
  MAX_QUOTE_TEXT_LENGTH,
  RenderSemaphore,
  exceedsQuoteTextLength,
  quoteTextLength,
} from "../domain/guard.js";
import { MESSAGES } from "../domain/messages.js";
import { avatarOrFallback } from "../domain/quote/avatar.js";
import { renderQuoteImage } from "../domain/quote/renderer.js";
import {
  canDeleteQuote,
  parseQuoteDeleteCustomId,
} from "../domain/quote-delete.js";
import { selectVariant, type QuoteRoute } from "../domain/variant.js";
import { logExecution, type CommandRoute } from "../platform/execution-log.js";
import type { Logger } from "../platform/logger.js";
import { saveQuoteArchive } from "../platform/quote-archive.js";
import {
  QUOTE_MESSAGE_COMMAND,
  QUOTE_SLASH_COMMAND,
  registerCommands,
} from "./commands.js";
import { buildQuoteDeleteRow } from "./delete-row.js";
import { startPresenceCycle } from "./presence-cycle.js";
import { attachReadyWatchdog } from "./watchdog.js";

type QuoteInteraction =
  ChatInputCommandInteraction | MessageContextMenuCommandInteraction;

export interface Bot {
  client: Client;
  start(): Promise<void>;
  stop(): Promise<void>;
}

export function createBot(config: Config, logger: Logger): Bot {
  const client = new Client({ intents: [GatewayIntentBits.Guilds] });
  const cooldown = new CooldownTracker();
  const renderSemaphore = new RenderSemaphore();
  let stopWatchdog: (() => void) | null = null;
  let stopPresence: (() => void) | null = null;

  client.on(Events.Error, (error) => {
    logger.error("Discord クライアントでエラーが発生しました:", error);
  });
  client.on(Events.ShardError, (error) => {
    logger.error("Discord シャードでエラーが発生しました:", error);
  });

  // ------------------------------------------------------------
  // Global display name (not server nickname), matching the original.
  // ------------------------------------------------------------
  const displayNameOf = (user: User): string =>
    user.displayName ?? user.username;

  async function tryBeginQuote(
    interaction: QuoteInteraction,
  ): Promise<boolean> {
    const remaining = cooldown.remainingMs(interaction.user.id);
    if (remaining > 0) {
      await interaction.reply({
        content: MESSAGES.cooldown(Math.ceil(remaining / 1000)),
        flags: MessageFlags.Ephemeral,
      });
      return false;
    }
    if (!renderSemaphore.tryAcquire()) {
      await interaction.reply({
        content: MESSAGES.busy,
        flags: MessageFlags.Ephemeral,
      });
      return false;
    }
    // -------------------------------------------------------
    // Rejected-for-busy attempts do not consume the cooldown.
    // -------------------------------------------------------
    cooldown.record(interaction.user.id);
    return true;
  }

  async function replyWithQuote(
    interaction: QuoteInteraction,
    args: { text: string; user: User; route: QuoteRoute },
  ): Promise<void> {
    const displayName = displayNameOf(args.user);
    const avatar = await avatarOrFallback(
      args.user.displayAvatarURL({ extension: "png", size: 512 }),
      displayName,
    );
    const png = await renderQuoteImage({
      text: args.text,
      displayName,
      username: args.user.username,
      avatar,
      // ---------------------------------------------------------
      // Exact variant only through the gate in domain/variant.ts.
      // ---------------------------------------------------------
      variant: selectVariant(
        args.route,
        interaction.user.id,
        config.exactAllowedUserIds,
      ),
      credit: client.user?.tag,
    });
    const message = await interaction.editReply({
      files: [new AttachmentBuilder(png, { name: "quote.png" })],
      components: [buildQuoteDeleteRow(args.user.id, interaction.user.id)],
    });
    // -----------------------------------------------------------
    // Audit archive (best-effort: failure never fails the reply).
    // -----------------------------------------------------------
    if (config.archiveEnabled) {
      try {
        await saveQuoteArchive(
          config.archiveDir,
          {
            route: args.route,
            guildId: interaction.guildId,
            channelId: interaction.channelId,
            messageId: message.id,
            requesterId: interaction.user.id,
            quotedUserId: args.user.id,
            text: args.text,
          },
          png,
        );
      } catch (e) {
        logger.error("生成画像のアーカイブ保存に失敗しました:", e);
      }
    }
  }

  async function handleQuoteDelete(
    interaction: ButtonInteraction,
  ): Promise<void> {
    const ids = parseQuoteDeleteCustomId(interaction.customId);
    if (!ids) return;
    if (!canDeleteQuote(interaction.user.id, ids)) {
      await interaction.reply({
        content: MESSAGES.deleteDenied,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    try {
      await interaction.deferUpdate();
      await interaction.message.delete();
    } catch (e) {
      logger.error("名言画像の削除に失敗しました:", e);
      try {
        await interaction.followUp({
          content: MESSAGES.deleteFailed,
          flags: MessageFlags.Ephemeral,
        });
      } catch {
        // ---------------------------------
        // Response itself failed; log only.
        // ---------------------------------
      }
    }
  }

  async function handleQuoteMessage(
    interaction: MessageContextMenuCommandInteraction,
  ): Promise<void> {
    const message = interaction.targetMessage;
    const text = message.content.trim();
    if (!text) {
      await interaction.reply({
        content: MESSAGES.emptyContextMessage,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (exceedsQuoteTextLength(text)) {
      await interaction.reply({
        content: MESSAGES.tooLong(quoteTextLength(text), MAX_QUOTE_TEXT_LENGTH),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (!(await tryBeginQuote(interaction))) return;
    try {
      await interaction.deferReply();
      await replyWithQuote(interaction, {
        text,
        user: message.author,
        route: "context",
      });
    } finally {
      renderSemaphore.release();
    }
  }

  async function handleQuoteSlash(
    interaction: ChatInputCommandInteraction,
  ): Promise<void> {
    const user = interaction.options.getUser("user", true);
    const text = interaction.options.getString("text", true).trim();
    if (!text) {
      await interaction.reply({
        content: MESSAGES.emptyText,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (!(await tryBeginQuote(interaction))) return;
    try {
      await interaction.deferReply();
      await replyWithQuote(interaction, { text, user, route: "slash" });
    } finally {
      renderSemaphore.release();
    }
  }

  client.once(Events.ClientReady, async (ready) => {
    stopPresence = startPresenceCycle(client, logger);
    try {
      await registerCommands(config.token, config.clientId, config.guildId);
      logger.info(`ログイン完了: ${ready.user.tag} (コマンド登録済み)`);
    } catch (e) {
      logger.error("コマンド登録に失敗しました:", e);
    }
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    if (
      interaction.isButton() &&
      parseQuoteDeleteCustomId(interaction.customId)
    ) {
      await handleQuoteDelete(interaction);
      return;
    }
    let route: CommandRoute;
    let chars: number;
    if (
      interaction.isMessageContextMenuCommand() &&
      interaction.commandName === QUOTE_MESSAGE_COMMAND
    ) {
      route = "context";
      chars = quoteTextLength(interaction.targetMessage.content.trim());
    } else if (
      interaction.isChatInputCommand() &&
      interaction.commandName === QUOTE_SLASH_COMMAND
    ) {
      route = "slash";
      chars = quoteTextLength(interaction.options.getString("text") ?? "");
    } else {
      return;
    }
    const meta = {
      cmd: "quote",
      route,
      guildId: interaction.guildId,
      channelId: interaction.channelId,
      userId: interaction.user.id,
      chars,
    };
    try {
      if (route === "context" && interaction.isMessageContextMenuCommand()) {
        await handleQuoteMessage(interaction);
      } else if (route === "slash" && interaction.isChatInputCommand()) {
        await handleQuoteSlash(interaction);
      }
      logExecution({ ...meta, ok: true });
    } catch (e) {
      logExecution({ ...meta, ok: false, error: e });
      logger.error("画像生成に失敗しました:", e);
      const msg = { content: MESSAGES.generationFailed };
      try {
        if (interaction.isRepliable()) {
          if (interaction.deferred || interaction.replied) {
            await interaction.editReply(msg);
          } else {
            await interaction.reply({
              ...msg,
              flags: MessageFlags.Ephemeral,
            });
          }
        }
      } catch {
        // ---------------------------------
        // Response itself failed; log only.
        // ---------------------------------
      }
    }
  });

  return {
    client,
    async start(): Promise<void> {
      stopWatchdog = attachReadyWatchdog(client, logger);
      await client.login(config.token);
    },
    async stop(): Promise<void> {
      stopPresence?.();
      stopWatchdog?.();
      await client.destroy();
    },
  };
}
