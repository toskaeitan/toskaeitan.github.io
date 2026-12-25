// Run node scripts/eitan-gradient.mjs when the dark palette changes.
// Bake the glows before 8-bit quantization. Each pixel uses the same threshold
// for all three channels so the dither does not introduce coloured speckles.
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { brandPalette } from "../src/utils/brand-palette.ts";

const rgb = (hex) => hex.slice(1).match(/../g).map((v) => Number.parseInt(v, 16));
const { surface, primaryContainer, tertiaryContainer } = brandPalette.dark;
const base = rgb(surface);
const green = rgb(primaryContainer);
const teal = rgb(tertiaryContainer);

// Ordered dithering approximates fractional colour levels within each 8×8 tile.
const bayer = [
	[0, 48, 12, 60, 3, 51, 15, 63],
	[32, 16, 44, 28, 35, 19, 47, 31],
	[8, 56, 4, 52, 11, 59, 7, 55],
	[40, 24, 36, 20, 43, 27, 39, 23],
	[2, 50, 14, 62, 1, 49, 13, 61],
	[34, 18, 46, 30, 33, 17, 45, 29],
	[10, 58, 6, 54, 9, 57, 5, 53],
	[42, 26, 38, 22, 41, 25, 37, 21],
];

async function generate(width, height, suffix) {
	const pixels = Buffer.alloc(width * height * 3);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const u = x / width;
			const v = y / height;
			const a = 0.24 * Math.exp(-9 * ((u - 0.12) ** 2 + (v - 0.12) ** 2));
			const b = 0.18 * Math.exp(-8 * ((u - 0.9) ** 2 + (v - 0.7) ** 2));
			const threshold = (bayer[y % 8][x % 8] + 0.5) / 64;
			for (let c = 0; c < 3; c++) {
				const value = base[c] + (green[c] - base[c]) * a + (teal[c] - base[c]) * b;
				pixels[3 * (y * width + x) + c] = Math.floor(value + threshold);
			}
		}
	}

	const output = new URL(`../src/assets/images/eitan-gradient${suffix}.webp`, import.meta.url);
	await sharp(pixels, { raw: { width, height, channels: 3 } })
		.webp({ lossless: true, effort: 6 })
		.toFile(fileURLToPath(output));
}

// Avoid averaging away the dither when scaling a desktop image down to a phone.
await generate(1440, 1080, "");
await generate(400, 840, "-mobile");
