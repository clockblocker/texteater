import { readFile } from "node:fs/promises";
import * as Electron from "electron";
import {
	buildDesktopCsp,
	DESKTOP_ORIGIN,
	DESKTOP_SCHEME,
	resolveStaticAssetPath,
} from "./protocol-paths.ts";

export { DESKTOP_ORIGIN };

/** Must run synchronously before `app.whenReady()`. */
export function registerDesktopSchemePrivileges(): void {
	Electron.protocol.registerSchemesAsPrivileged([
		{
			scheme: DESKTOP_SCHEME,
			privileges: {
				standard: true,
				secure: true,
				supportFetchAPI: true,
				corsEnabled: true,
				stream: true,
				codeCache: true,
			},
		},
	]);
}

export function installDesktopProtocol(rendererRoot: string): void {
	const csp = buildDesktopCsp();
	Electron.protocol.handle(DESKTOP_SCHEME, async (request) => {
		const resolved = resolveStaticAssetPath(rendererRoot, request.url);
		if (!resolved) {
			return new Response("Not Found", {
				status: 404,
				headers: { "Content-Type": "text/plain; charset=utf-8" },
			});
		}

		const body = await readFile(resolved.filePath);
		const headers = new Headers({
			"Content-Type": resolved.contentType,
		});
		if (resolved.isHtml) {
			headers.set("Content-Security-Policy", csp);
			headers.set("Cache-Control", "no-store");
		}
		return new Response(body, { status: 200, headers });
	});
}
