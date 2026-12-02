import { existsSync, statSync } from "node:fs";
import { extname, normalize, relative, resolve } from "node:path";

export const DESKTOP_SCHEME = "texteater";
const DESKTOP_HOST = "app";
export const DESKTOP_ORIGIN = `${DESKTOP_SCHEME}://${DESKTOP_HOST}`;

const MIME_TYPES: Readonly<Record<string, string>> = {
	".css": "text/css; charset=utf-8",
	".gif": "image/gif",
	".html": "text/html; charset=utf-8",
	".ico": "image/x-icon",
	".jpeg": "image/jpeg",
	".jpg": "image/jpeg",
	".js": "text/javascript; charset=utf-8",
	".json": "application/json; charset=utf-8",
	".mjs": "text/javascript; charset=utf-8",
	".png": "image/png",
	".svg": "image/svg+xml",
	".txt": "text/plain; charset=utf-8",
	".wasm": "application/wasm",
	".webp": "image/webp",
	".woff": "font/woff",
	".woff2": "font/woff2",
};

interface ResolvedAsset {
	readonly filePath: string;
	readonly isHtml: boolean;
	readonly contentType: string;
}

export function buildDesktopCsp(): string {
	return [
		"default-src 'self'",
		`script-src 'self' ${DESKTOP_SCHEME}:`,
		"connect-src 'self' blob: http: https: ws: wss:",
		`img-src 'self' ${DESKTOP_SCHEME}: blob: data: http: https:`,
		`media-src 'self' ${DESKTOP_SCHEME}: blob: http: https:`,
		"style-src 'self' 'unsafe-inline'",
		`font-src 'self' ${DESKTOP_SCHEME}: data:`,
		"worker-src 'self' blob:",
		"object-src 'none'",
		"base-uri 'self'",
		"form-action 'self'",
	].join("; ");
}

function contentTypeForPath(filePath: string): string {
	const extension = extname(filePath).toLowerCase();
	return MIME_TYPES[extension] ?? "application/octet-stream";
}

function isFileInsideRoot(rootDir: string, candidatePath: string): boolean {
	const rel = relative(rootDir, candidatePath);
	return rel !== "" && !rel.startsWith("..") && !rel.includes("..\\");
}

function isRegularFile(filePath: string): boolean {
	try {
		return existsSync(filePath) && statSync(filePath).isFile();
	} catch {
		return false;
	}
}

/**
 * Resolves a `texteater://app/...` URL to a static file inside `rendererRoot`,
 * falling back to `index.html` for path-based SPA routes (tf-demo ADR 0015).
 */
export function resolveStaticAssetPath(
	rendererRoot: string,
	requestUrl: string,
): ResolvedAsset | null {
	let parsed: URL;
	try {
		parsed = new URL(requestUrl);
	} catch {
		return null;
	}

	if (
		parsed.protocol !== `${DESKTOP_SCHEME}:` ||
		parsed.host !== DESKTOP_HOST
	) {
		return null;
	}

	const normalizedRoot = resolve(rendererRoot);
	let decodedPath: string;
	try {
		decodedPath = decodeURIComponent(parsed.pathname);
	} catch {
		return null;
	}

	const stripped = decodedPath.replace(/^\/+/, "");
	if (stripped !== "") {
		const candidate = resolve(normalizedRoot, normalize(stripped));
		if (
			isFileInsideRoot(normalizedRoot, candidate) &&
			isRegularFile(candidate)
		) {
			const contentType = contentTypeForPath(candidate);
			return {
				filePath: candidate,
				isHtml: extname(candidate).toLowerCase() === ".html",
				contentType,
			};
		}

		// Do not serve index.html for missing static assets under /assets/
		// so broken bundles fail loudly instead of returning HTML as JS/CSS.
		if (stripped.startsWith("assets/") && extname(stripped) !== "") {
			return null;
		}
	}

	const indexPath = resolve(normalizedRoot, "index.html");
	if (!isRegularFile(indexPath)) {
		return null;
	}

	return {
		filePath: indexPath,
		isHtml: true,
		contentType: "text/html; charset=utf-8",
	};
}
