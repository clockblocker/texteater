import { spawnSync } from "node:child_process";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DESKTOP_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const REPO_ROOT = dirname(dirname(DESKTOP_ROOT));
const SOURCE_ICON_PNG = join(
	REPO_ROOT,
	"img",
	"code",
	"textfresser-mascot.png",
);

/**
 * Wraps a 256x256 PNG inside a valid single-entry Windows ICO container
 * (supported by Windows Vista+ and electron-builder/rcedit without external tools).
 */
export function encodePngAsIco(pngBytes: Uint8Array): Uint8Array {
	const headerSize = 6;
	const entrySize = 16;
	const offset = headerSize + entrySize;
	const out = new Uint8Array(offset + pngBytes.byteLength);
	const view = new DataView(out.buffer);

	// ICONDIR
	view.setUint16(0, 0, true); // reserved
	view.setUint16(2, 1, true); // type = ICO
	view.setUint16(4, 1, true); // count = 1

	// ICONDIRENTRY (0 means 256px)
	out[6] = 0; // width = 256
	out[7] = 0; // height = 256
	out[8] = 0; // color palette count
	out[9] = 0; // reserved
	view.setUint16(10, 1, true); // color planes
	view.setUint16(12, 32, true); // bits per pixel
	view.setUint32(14, pngBytes.byteLength, true);
	view.setUint32(18, offset, true);

	out.set(pngBytes, offset);
	return out;
}

function resizePngMac(src: string, dest: string, size: number): void {
	const res = spawnSync(
		"sips",
		["-z", String(size), String(size), src, "--out", dest],
		{ stdio: "pipe" },
	);
	if (res.status !== 0) {
		throw new Error(`sips failed to resize ${src} to ${size}px`);
	}
}

export function buildIcons(outputDir = join(DESKTOP_ROOT, "build-resources")): {
	readonly pngPath: string;
	readonly icnsPath?: string;
	readonly icoPath: string;
} {
	if (!existsSync(SOURCE_ICON_PNG)) {
		throw new Error(`Missing source icon at ${SOURCE_ICON_PNG}`);
	}

	mkdirSync(outputDir, { recursive: true });
	const pngPath = join(outputDir, "icon.png");
	const icoPath = join(outputDir, "icon.ico");
	const icnsPath = join(outputDir, "icon.icns");

	if (process.platform === "darwin") {
		resizePngMac(SOURCE_ICON_PNG, pngPath, 1024);

		const png256Path = join(outputDir, ".tmp-icon-256.png");
		try {
			resizePngMac(SOURCE_ICON_PNG, png256Path, 256);
			writeFileSync(icoPath, encodePngAsIco(readFileSync(png256Path)));
		} finally {
			rmSync(png256Path, { force: true });
		}

		const iconsetDir = join(outputDir, ".tmp-icon.iconset");
		rmSync(iconsetDir, { recursive: true, force: true });
		mkdirSync(iconsetDir, { recursive: true });

		const entries: ReadonlyArray<readonly [string, number]> = [
			["icon_16x16.png", 16],
			["icon_16x16@2x.png", 32],
			["icon_32x32.png", 32],
			["icon_32x32@2x.png", 64],
			["icon_128x128.png", 128],
			["icon_128x128@2x.png", 256],
			["icon_256x256.png", 256],
			["icon_256x256@2x.png", 512],
			["icon_512x512.png", 512],
			["icon_512x512@2x.png", 1024],
		];
		try {
			for (const [name, size] of entries) {
				resizePngMac(SOURCE_ICON_PNG, join(iconsetDir, name), size);
			}
			const iconutil = spawnSync(
				"iconutil",
				["-c", "icns", iconsetDir, "-o", icnsPath],
				{ stdio: "inherit" },
			);
			if (iconutil.status !== 0) {
				throw new Error("iconutil failed to build icon.icns");
			}
		} finally {
			rmSync(iconsetDir, { recursive: true, force: true });
		}

		process.stdout.write(
			`[tf-desktop] Built icons in ${outputDir} (icon.icns, icon.ico, icon.png)\n`,
		);
		return { pngPath, icnsPath, icoPath };
	}

	// Non-macOS hosts (e.g., Windows/Linux CI): copy PNG and wrap into ICO directly.
	copyFileSync(SOURCE_ICON_PNG, pngPath);
	writeFileSync(icoPath, encodePngAsIco(readFileSync(SOURCE_ICON_PNG)));
	process.stdout.write(
		`[tf-desktop] Built icons in ${outputDir} (icon.ico, icon.png)\n`,
	);
	return { pngPath, icoPath };
}

if (
	process.argv[1] &&
	pathToFileURL(process.argv[1]).href === import.meta.url
) {
	buildIcons();
}
