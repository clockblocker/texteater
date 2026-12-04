import {
	extractYoutubeVideoId,
	inspectYoutubeTabInMainWorld,
} from "./youtube.js";

const DEFAULT_APP_URL = "http://127.0.0.1:5173";
const STORAGE_KEY_APP_URL = "appUrl";
const SUPPORTED_LANGUAGES = ["de", "nl"];
const ARTICLE_SEND_LABEL = "Send article to Textfresser";
const YOUTUBE_SEND_LABEL = "Send video & transcript to Textfresser";

const form = document.getElementById("clip-form");
const appUrlInput = document.getElementById("app-url");
const sendButton = document.getElementById("send-button");
const statusMessage = document.getElementById("status-message");
const pagePreview = document.getElementById("page-preview");
const languageHint = document.getElementById("language-hint");
const languageInputs = Array.from(
	document.querySelectorAll('input[name="language"]'),
);

let activeTab = null;
let activeTabIsYoutube = false;
let selectedLanguage = "de";
let userSelectedLanguage = false;
let canClipActiveTab = false;
let isSending = false;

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

function setStatus(message, tone = "idle") {
	statusMessage.textContent = message;
	statusMessage.dataset.tone = tone;
}

function setLanguage(language, hint = "") {
	selectedLanguage = SUPPORTED_LANGUAGES.includes(language) ? language : "de";
	for (const input of languageInputs) {
		input.checked = input.value === selectedLanguage;
	}
	languageHint.textContent = hint;
}

function setBusy(busy) {
	isSending = busy;
	sendButton.disabled = busy || !canClipActiveTab;
	sendButton.textContent = busy
		? activeTabIsYoutube
			? "Extracting captions…"
			: "Sending article…"
		: activeTabIsYoutube
			? YOUTUBE_SEND_LABEL
			: ARTICLE_SEND_LABEL;
	appUrlInput.disabled = busy;
	for (const input of languageInputs) {
		input.disabled = busy;
	}
}

function readPageLanguage() {
	const metaLang =
		document
			.querySelector('meta[http-equiv="content-language" i]')
			?.getAttribute("content") ??
		document
			.querySelector('meta[property="og:locale"]')
			?.getAttribute("content") ??
		"";
	return {
		lang: document.documentElement?.lang || metaLang,
		title: document.title || "",
	};
}

async function detectActiveTabLanguage(tabId) {
	try {
		const results = await chrome.scripting.executeScript({
			target: { tabId },
			func: readPageLanguage,
		});
		const info = results[0]?.result;
		if (!info) return;
		if (info.title) {
			pagePreview.textContent = info.title;
			pagePreview.title = info.title;
		}
		const detected = detectSupportedLanguage(info.lang);
		if (detected && !userSelectedLanguage) {
			setLanguage(detected, "Detected from page");
		}
	} catch {
		// Restricted tabs or transient script errors fall back to manual toggle.
	}
}

async function persistAppUrl(raw) {
	const parsed = normalizeHttpUrl(raw);
	if (!parsed) return;
	const cleaned = parsed.href.replace(/\/+$/u, "");
	await chrome.storage.local.set({ [STORAGE_KEY_APP_URL]: cleaned });
}

function matchPatternFor(url) {
	return `${url.protocol}//${url.hostname}/*`;
}

async function ensureOriginPermission(url) {
	const origins = [matchPatternFor(url)];
	const alreadyGranted = await chrome.permissions.contains({ origins });
	if (alreadyGranted) return true;
	return chrome.permissions.request({ origins });
}

async function inspectActiveYoutubeTab(tabId) {
	try {
		const results = await chrome.scripting.executeScript({
			target: { tabId },
			world: "MAIN",
			func: inspectYoutubeTabInMainWorld,
			args: [SUPPORTED_LANGUAGES],
		});
		const info = results[0]?.result;
		if (!info) return;
		if (info.title) {
			pagePreview.textContent = info.title;
			pagePreview.title = info.title;
		}
		const firstTrack = Array.isArray(info.tracks) ? info.tracks[0] : null;
		if (firstTrack && !userSelectedLanguage) {
			const autoSuffix = firstTrack.kind === "asr" ? " (auto)" : "";
			setLanguage(
				firstTrack.language,
				`YouTube · ${firstTrack.label}${autoSuffix}`,
			);
		} else if (!firstTrack) {
			languageHint.textContent = "No DE/NL captions detected";
		}
	} catch {
		// Fall back cleanly to manual language selection.
	}
}

async function init() {
	const stored = await chrome.storage.local.get(STORAGE_KEY_APP_URL);
	const savedUrl =
		typeof stored[STORAGE_KEY_APP_URL] === "string" &&
		stored[STORAGE_KEY_APP_URL].trim().length > 0
			? stored[STORAGE_KEY_APP_URL]
			: DEFAULT_APP_URL;
	appUrlInput.value = savedUrl;

	const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
	activeTab = tabs[0] ?? null;
	const parsedTabUrl = normalizeHttpUrl(activeTab?.url ?? "");

	if (!activeTab?.id || !parsedTabUrl) {
		canClipActiveTab = false;
		activeTabIsYoutube = false;
		pagePreview.textContent = "No article page open";
		setStatus(
			"Open an http:// or https:// article or YouTube video to clip it.",
		);
		setBusy(false);
		return;
	}

	activeTabIsYoutube = extractYoutubeVideoId(parsedTabUrl.href) !== null;
	canClipActiveTab = true;
	const previewText = activeTab.title || parsedTabUrl.hostname;
	pagePreview.textContent = previewText;
	pagePreview.title = previewText;
	setBusy(false);
	if (activeTabIsYoutube) {
		await inspectActiveYoutubeTab(activeTab.id);
	} else {
		await detectActiveTabLanguage(activeTab.id);
	}
}

for (const input of languageInputs) {
	input.addEventListener("click", () => {
		userSelectedLanguage = true;
	});
	input.addEventListener("keydown", (event) => {
		if (
			event.key === " " ||
			event.key === "Enter" ||
			event.key === "ArrowLeft" ||
			event.key === "ArrowRight" ||
			event.key === "ArrowUp" ||
			event.key === "ArrowDown"
		) {
			userSelectedLanguage = true;
		}
	});
	input.addEventListener("change", () => {
		userSelectedLanguage = true;
		if (input.checked) {
			setLanguage(input.value, "");
		}
	});
}

appUrlInput.addEventListener("change", () => {
	void persistAppUrl(appUrlInput.value);
});

appUrlInput.addEventListener("blur", () => {
	void persistAppUrl(appUrlInput.value);
});

form.addEventListener("submit", async (event) => {
	event.preventDefault();
	if (isSending || !canClipActiveTab || !activeTab?.id) return;

	const parsedAppUrl = normalizeHttpUrl(appUrlInput.value);
	if (!parsedAppUrl) {
		setStatus("Enter a valid http:// or https:// App URL.", "error");
		appUrlInput.focus();
		return;
	}

	const appUrl = parsedAppUrl.href.replace(/\/+$/u, "");
	appUrlInput.value = appUrl;
	await chrome.storage.local.set({ [STORAGE_KEY_APP_URL]: appUrl });

	try {
		const granted = await ensureOriginPermission(parsedAppUrl);
		if (!granted) {
			setStatus(
				`Permission is required to hand off articles to ${parsedAppUrl.origin}.`,
				"error",
			);
			return;
		}
	} catch (error) {
		setStatus(
			error instanceof Error
				? error.message
				: "Could not request access to the App URL.",
			"error",
		);
		return;
	}

	setBusy(true);
	setStatus(
		activeTabIsYoutube
			? "Reading captions and sending video to Textfresser…"
			: "Sending article to Textfresser…",
		"busy",
	);

	try {
		const response = await chrome.runtime.sendMessage({
			type: "texteater:clip-active-tab",
			sourceTabId: activeTab.id,
			appUrl,
			language: selectedLanguage,
		});
		if (response?.ok) {
			setStatus(
				activeTabIsYoutube
					? "Video & transcript sent to Textfresser."
					: "Article sent to Textfresser.",
				"success",
			);
		} else {
			setStatus(
				response?.message ||
					(activeTabIsYoutube
						? "Could not send YouTube transcript to Textfresser."
						: "Could not send article to Textfresser."),
				"error",
			);
		}
	} catch (error) {
		setStatus(
			error instanceof Error
				? error.message
				: "Could not reach the clipper background worker.",
			"error",
		);
	} finally {
		setBusy(false);
	}
});

void init();
