// ------------------------------------------------------------
// User-facing Japanese strings, catalogued in one place so parity with
// the production bot is machine-checkable (tests/parity.test.ts against
// tests/fixtures/strings.json, extracted from the original source).
// ------------------------------------------------------------

export const MESSAGES = {
  slashDescription: "指定したユーザーの発言として、名言風の画像を捏造します",
  userOptionDescription: "発言者にするユーザー",
  textOptionDescription: (max: number): string =>
    `発言したことにするテキスト (最大${max}文字)`,
  cooldown: (seconds: number): string =>
    `連続して使えません。あと ${seconds} 秒お待ちください。`,
  busy: "ただいま混み合っています。少し時間をおいてもう一度お試しください。",
  deleteLabel: "削除する",
  deleteDenied: "この名言画像を消せるのは、引用された本人と作成者だけです。",
  deleteFailed:
    "削除に失敗しました。すでに消えているか、Bot にメッセージ削除の権限がありません。",
  emptyContextMessage:
    "テキストのないメッセージ (画像・埋め込みのみ) からは名言画像を作れません。",
  tooLong: (length: number, max: number): string =>
    `テキストが長すぎます (${length}文字)。` +
    `名言画像にできるのは最大${max}文字までです。短いメッセージでお試しください。`,
  emptyText: "テキストが空です。",
  generationFailed:
    "画像の生成に失敗しました。時間をおいてもう一度お試しください。",
} as const;
