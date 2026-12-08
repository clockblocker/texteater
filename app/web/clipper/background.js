import {
	captureYoutubeTranscriptInMainWorld,
	extractYoutubeVideoId,
} from "./youtube.js";

const MAX_CLIPPED_HTML_BYTES = 5 * 1024 * 1024;
const SUPPORTED_LANGUAGES = ["de", "nl"];
const TAB_LOAD_TIMEOUT_MS = 15_000;

const encoder = new TextEncoder();

function normalizeHttpUrl(raw) {
	if (typeof raw !== "string") return null;
	const trimmed = raw.trim();
	if (trimmed.length === 0) return null;
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
			return null;
		}
		parsed.hash = "";
		return parsed;
	} catch {
		return null;
	}
}

function detectSupportedLanguage(langTag) {
	if (typeof langTag !== "string") return null;
	const primary = langTag
		.trim()
		.toLowerCase()
		.split(/[-_,\s]+/u)[0];
	return SUPPORTED_LANGUAGES.includes(primary) ? primary : null;
}

/** Runs inside the active article tab to capture rendered DOM HTML and metadata. */
function capturePageSnapshot() {
	const metaLang =
		document
			.querySelector('meta[http-equiv="content-language" i]')
			?.getAttribute("content") ??
		document
			.querySelector('meta[property="og:locale"]')
			?.getAttribute("content") ??
		"";
	return {
		html: document.documentElement?.outerHTML ?? "",
		url: window.location.href,
		title: document.title ?? "",
		lang: document.documentElement?.lang || metaLang,
	};
}

/**
 * Runs inside the Textfresser tab: handshakes readiness via `texteater:clip-ping`
 * / `texteater:clip-ready`, then posts `texteater:clip` or `texteater:clip-youtube`.
 */
function deliverClipToApp(payload) {
	const origin = window.location.origin;
	const HANDSHAKE_TIMEOUT_MS = 12_000;
	const PING_INTERVAL_MS = 150;
	const ACK_TIMEOUT_MS = 5_000;

	function waitForReady() {
		return new Promise((resolve, reject) => {
			let settled = false;
			let pingTimer = null;
			let timeoutTimer = null;

			function cleanup() {
				window.removeEventListener("message", onMessage);
				if (pingTimer !== null) clearInterval(pingTimer);
				if (timeoutTimer !== null) clearTimeout(timeoutTimer);
			}

			function onMessage(event) {
				if (event.source !== window || event.origin !== origin) return;
				const data = event.data;
				if (
					data &&
					typeof data === "object" &&
					data.type === "texteater:clip-ready"
				) {
					settled = true;
					cleanup();
					resolve(data);
				}
			}

			window.addEventListener("message", onMessage);
			const ping = () => {
				if (!settled) {
					window.postMessage({ type: "texteater:clip-ping" }, origin);
				}
			};
			ping();
			pingTimer = setInterval(ping, PING_INTERVAL_MS);
			timeoutTimer = setTimeout(() => {
				if (!settled) {
					cleanup();
					reject(
						new Error(
							"Textfresser did not respond. Check that the App URL points to a running Textfresser tab.",
						),
					);
				}
			}, HANDSHAKE_TIMEOUT_MS);
		});
	}

	function sendClipAndAwaitAck() {
		return new Promise((resolve, reject) => {
			let settled = false;
			let timeoutTimer = null;

			function cleanup() {
				window.removeEventListener("message", onMessage);
				if (timeoutTimer !== null) clearTimeout(timeoutTimer);
			}

			function onMessage(event) {
				if (event.source !== window || event.origin !== origin) return;
				const data = event.data;
				if (!data || typeof data !== "object") return;
				if (data.type === "texteater:clip-ack") {
					settled = true;
					cleanup();
					resolve({ ok: true, status: data.status });
				} else if (data.type === "texteater:clip-done") {
					settled = true;
					cleanup();
					resolve({
						ok: data.status === "Accepted",
						status: data.status,
						message: data.message,
					});
				}
			}

			window.addEventListener("message", onMessage);
			window.postMessage(
				payload.kind === "youtube"
					? {
							type: "texteater:clip-youtube",
							videoId: payload.videoId,
							url: payload.url,
							title: payload.title,
							channelTitle: payload.channelTitle,
							durationMs: payload.durationMs,
							chapters: payload.chapters,
							language: payload.language,
							captionTrack: payload.captionTrack,
							cues: payload.cues,
						}
					: {
							type: "texteater:clip",
							html: payload.html,
							url: payload.url,
							title: payload.title,
							language: payload.language,
						},
				origin,
			);
			timeoutTimer = setTimeout(() => {
				if (!settled) {
					cleanup();
					reject(
						new Error(
							"Textfresser did not acknowledge the clipped content.",
						),
					);
				}
			}, ACK_TIMEOUT_MS);
		});
	}

	return waitForReady().then(sendClipAndAwaitAck);
}

function waitForTabComplete(tabId) {
	return new Promise((resolve, reject) => {
		let done = false;
		const timer = setTimeout(() => {
			if (!done) {
				done = true;
				chrome.tabs.onUpdated.removeListener(onUpdated);
				reject(new Error("Timed out waiting for the Textfresser tab."));
			}
		}, TAB_LOAD_TIMEOUT_MS);

		function finish(tab) {
			if (done) return;
			done = true;
			clearTimeout(timer);
			chrome.tabs.onUpdated.removeListener(onUpdated);
			resolve(tab);
		}

		function onUpdated(updatedTabId, info, tab) {
			if (updatedTabId === tabId && info.status === "complete") {
				finish(tab);
			}
		}

		chrome.tabs.onUpdated.addListener(onUpdated);
		chrome.tabs
			.get(tabId)
			.then((tab) => {
				if (tab.status === "complete") finish(tab);
			})
			.catch((error) => {
				if (!done) {
					done = true;
					clearTimeout(timer);
					chrome.tabs.onUpdated.removeListener(onUpdated);
					reject(error);
				}
			});
	});
}

function matchPatternFor(url) {
	return `${url.protocol}//${url.hostname}/*`;
}

async function openOrFocusAppTab(targetUrl, preferredWindowId) {
	const candidates = await chrome.tabs.query({
		url: matchPatternFor(targetUrl),
	});
	// Match patterns ignore port numbers, so filter by exact origin.
	const exactMatches = candidates.filter((tab) => {
		if (!tab.id || !tab.url) return false;
		try {
			return new URL(tab.url).origin === targetUrl.origin;
		} catch {
			return false;
		}
	});
	const existing =
		exactMatches.find((tab) => tab.windowId === preferredWindowId) ??
		exactMatches[0];

	if (existing?.id !== undefined) {
		await chrome.windows.update(existing.windowId, { focused: true });
		await chrome.tabs.update(existing.id, { active: true });
		return existing.status === "complete"
			? existing
			: waitForTabComplete(existing.id);
	}

	const created = await chrome.tabs.create({
		url: targetUrl.href,
		active: true,
	});
	if (created.id === undefined) {
		throw new Error("Could not open a Textfresser tab.");
	}
	return waitForTabComplete(created.id);
}

async function captureFromTab(tabId) {
	const results = await chrome.scripting.executeScript({
		target: { tabId },
		func: capturePageSnapshot,
	});
	const snapshot = results[0]?.result;
	if (!snapshot || typeof snapshot.html !== "string" || !snapshot.html) {
		throw new Error("Could not read HTML from the active tab.");
	}
	if (!normalizeHttpUrl(snapshot.url)) {
		throw new Error("Only http:// and https:// pages can be clipped.");
	}
	if (encoder.encode(snapshot.html).byteLength > MAX_CLIPPED_HTML_BYTES) {
		throw new Error(
			"This page is larger than the 5 MB clipping limit. Copy the article text and paste it instead.",
		);
	}
	return snapshot;
}

async function captureYoutubeFromTab(tabId, requestedLanguage) {
	const results = await chrome.scripting.executeScript({
		target: { tabId },
		world: "MAIN",
		func: captureYoutubeTranscriptInMainWorld,
		args: [requestedLanguage, SUPPORTED_LANGUAGES],
	});
	const outcome = results[0]?.result;
	if (!outcome?.ok) {
		throw new Error(
			outcome?.message ||
				"Could not read captions from the active YouTube tab.",
		);
	}
	return outcome;
}

async function handleClipActiveTab(message) {
	const sourceTabId = message.sourceTabId;
	if (typeof sourceTabId !== "number") {
		return { ok: false, message: "No active tab was provided." };
	}
	const targetUrl = normalizeHttpUrl(message.appUrl);
	if (!targetUrl) {
		return {
			ok: false,
			message: "Enter a valid http:// or https:// App URL.",
		};
	}

	let sourceWindowId;
	let sourceTabUrl = "";
	try {
		const sourceTab = await chrome.tabs.get(sourceTabId);
		sourceWindowId = sourceTab.windowId;
		sourceTabUrl = sourceTab.url ?? "";
	} catch {
		sourceWindowId = undefined;
	}

	const isYoutube = extractYoutubeVideoId(sourceTabUrl) !== null;
	let deliveryPayload;
	if (isYoutube) {
		const requestedLanguage = SUPPORTED_LANGUAGES.includes(message.language)
			? message.language
			: "de";
		const yt = await captureYoutubeFromTab(sourceTabId, requestedLanguage);
		deliveryPayload = {
			kind: "youtube",
			videoId: yt.videoId,
			url: yt.url,
			title: yt.title || undefined,
			channelTitle: yt.channelTitle || undefined,
			durationMs: yt.durationMs,
			chapters: yt.chapters,
			captionTrack: yt.captionTrack || undefined,
			language: yt.language,
			cues: yt.cues,
		};
	} else {
		const snapshot = await captureFromTab(sourceTabId);
		const language = SUPPORTED_LANGUAGES.includes(message.language)
			? message.language
			: (detectSupportedLanguage(snapshot.lang) ?? "de");
		deliveryPayload = {
			kind: "html",
			html: snapshot.html,
			url: snapshot.url,
			title: snapshot.title || undefined,
			language,
		};
	}

	const appTab = await openOrFocusAppTab(targetUrl, sourceWindowId);
	if (appTab.id === undefined) {
		return { ok: false, message: "Could not locate the Textfresser tab." };
	}

	try {
		const handoffResults = await chrome.scripting.executeScript({
			target: { tabId: appTab.id },
			func: deliverClipToApp,
			args: [deliveryPayload],
		});
		const outcome = handoffResults[0]?.result;
		if (!outcome?.ok) {
			return {
				ok: false,
				message:
					outcome?.message ||
					(isYoutube
						? "Textfresser rejected the YouTube transcript."
						: "Textfresser rejected the clipped article."),
			};
		}
		return { ok: true, kind: deliveryPayload.kind };
	} catch (error) {
		const detail = error instanceof Error ? error.message : "";
		return {
			ok: false,
			message:
				detail ||
				`Could not connect to Textfresser at ${targetUrl.origin}. Make sure the app is running.`,
		};
	}
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
	if (message?.type !== "texteater:clip-active-tab") {
		return false;
	}
	void handleClipActiveTab(message)
		.then((result) => sendResponse(result))
		.catch((error) => {
			sendResponse({
				ok: false,
				message:
					error instanceof Error
						? error.message
						: "Unexpected error clipping this page.",
			});
		});
	return true;
});
