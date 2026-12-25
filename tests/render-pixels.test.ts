// 📌 Image-layout parity checks at the pixel level: dimensions, black
// background, grayscale avatar area, bright quote text on the right,
// and a credit mark in the bottom-right corner.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import {
  IMAGE_HEIGHT,
  IMAGE_WIDTH,
  renderQuoteImage,
} from "../src/domain/quote/renderer.js";

async function renderPixels(variant?: "exact" | "standard") {
  const avatar = createCanvas(400, 400);
  const actx = avatar.getContext("2d");
  actx.fillStyle = "#c0392b";
  actx.fillRect(0, 0, 400, 400);
  const png = await renderQuoteImage({
    text: "テストの名言です",
    displayName: "テスト太郎",
    username: "test_taro",
    avatar,
    variant,
  });
  const img = await loadImage(png);
  assert.equal(img.width, IMAGE_WIDTH);
  assert.equal(img.height, IMAGE_HEIGHT);
  const canvas = createCanvas(IMAGE_WIDTH, IMAGE_HEIGHT);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT).data;
}

function pixel(data: Uint8ClampedArray, x: number, y: number): number[] {
  const i = (y * IMAGE_WIDTH + x) * 4;
  return [data[i], data[i + 1], data[i + 2]];
}

function brightCount(
  data: Uint8ClampedArray,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  threshold: number,
): number {
  let n = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const [r, g, b] = pixel(data, x, y);
      if (r > threshold && g > threshold && b > threshold) n++;
    }
  }
  return n;
}

for (const variant of ["standard", "exact"] as const) {
  test(`${variant}: レイアウト主要要素 (背景/グレースケール/本文/クレジット)`, async () => {
    const data = await renderPixels(variant);
    // 📌 Right side background is black away from text.
    assert.deepEqual(pixel(data, 1190, 10), [0, 0, 0]);
    // 📌 Avatar area is grayscale (r == g == b) and not black at far left.
    const [r, g, b] = pixel(data, 30, 315);
    assert.equal(r, g);
    assert.equal(g, b);
    assert.ok(r > 20, "アバター領域が描かれている");
    // 📌 Quote/name text: many bright pixels in the right-center block.
    // Actual counts are ~6000/~600 locally, so the thresholds keep a
    // wide margin for rasterizer differences while still catching a
    // missing text/credit render. Counts are in the messages so a CI
    // failure shows how far off the render was.
    const textPixels = brightCount(data, 580, 1150, 150, 500, 180);
    assert.ok(
      textPixels > 500,
      `引用文・名前が描かれている (bright=${textPixels})`,
    );
    // 🤖 Credit text in the bottom-right corner.
    const creditPixels = brightCount(data, 900, 1200, 590, 630, 60);
    assert.ok(
      creditPixels > 30,
      `クレジットが描かれている (bright=${creditPixels})`,
    );
  });
}

test("colorAvatar: standardではアバターがカラーのまま、exactではグレースケール維持", async () => {
  const avatar = createCanvas(400, 400);
  const actx = avatar.getContext("2d");
  actx.fillStyle = "#c0392b";
  actx.fillRect(0, 0, 400, 400);
  for (const [variant, expectColor] of [
    ["standard", true],
    ["exact", false],
  ] as const) {
    const png = await renderQuoteImage({
      text: "テストの名言です",
      displayName: "テスト太郎",
      username: "test_taro",
      avatar,
      variant,
      colorAvatar: true,
    });
    const img = await loadImage(png);
    const canvas = createCanvas(IMAGE_WIDTH, IMAGE_HEIGHT);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT).data;
    const [r, g, b] = pixel(data, 30, 315);
    if (expectColor) {
      assert.ok(r > g + 30 && r > b + 30, `カラー維持 (r=${r} g=${g} b=${b})`);
    } else {
      assert.equal(r, g);
      assert.equal(g, b);
    }
  }
});
