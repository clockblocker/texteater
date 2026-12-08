/**
 * YouTube video detection and MAIN-world caption + chapter extraction for
 * Textfresser Clipper.
 *
 * Every function passed to `chrome.scripting.executeScript` below is intentionally
 * self-contained (zero outer closures) because Chrome serializes the function body.
 */

const YOUTUBE_HOSTS = new Set([
	"youtube.com",
	"www.youtube.com",
	"m.youtube.com",
	"music.youtube.com",
	"youtube-nocookie.com",
	"www.youtube-nocookie.com",
]);

const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/u;

export function extractYoutubeVideoId(rawUrl) {
	if (typeof rawUrl !== "string") return null;
	let parsed;
	try {
		parsed = new URL(rawUrl.trim());
	} catch {
		return null;
	}
	if (parsed.protocol !== "http:" && parsed.protocol !== "https:")
		return null;
	const host = parsed.hostname.toLowerCase();
	if (host === "youtu.be") {
		const id = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
		return YOUTUBE_VIDEO_ID_PATTERN.test(id) ? id : null;
	}
	if (!YOUTUBE_HOSTS.has(host)) return null;
	const parts = parsed.pathname.split("/").filter(Boolean);
	if (parts[0] === "watch") {
		const id = parsed.searchParams.get("v") ?? "";
		return YOUTUBE_VIDEO_ID_PATTERN.test(id) ? id : null;
	}
	if (
		(parts[0] === "shorts" ||
			parts[0] === "embed" ||
			parts[0] === "live" ||
			parts[0] === "v") &&
		parts[1]
	) {
		return YOUTUBE_VIDEO_ID_PATTERN.test(parts[1]) ? parts[1] : null;
	}
	return null;
}

/**
 * Injected into YouTube's MAIN world by the popup to inspect the active video's
 * title and available German/Dutch caption tracks without touching playback.
 */
export function inspectYoutubeTabInMainWorld(supportedLanguages) {
	const idPattern = /^[A-Za-z0-9_-]{11}$/u;
	function currentVideoId() {
		try {
			const url = new URL(window.location.href);
			const parts = url.pathname.split("/").filter(Boolean);
			if (parts[0] === "watch") {
				const v = url.searchParams.get("v") ?? "";
				if (idPattern.test(v)) return v;
			}
			if (
				(parts[0] === "shorts" ||
					parts[0] === "live" ||
					parts[0] === "embed") &&
				parts[1] &&
				idPattern.test(parts[1])
			) {
				return parts[1];
			}
		} catch {
			// Fall back to player response below.
		}
		return null;
	}

	const player = document.querySelector("#movie_player");
	const liveResponse =
		typeof player?.getPlayerResponse === "function"
			? player.getPlayerResponse()
			: null;
	const fallbackResponse = window.ytInitialPlayerResponse ?? null;
	const urlVideoId = currentVideoId();
	const playerResponse =
		liveResponse &&
		(!urlVideoId || liveResponse?.videoDetails?.videoId === urlVideoId)
			? liveResponse
			: fallbackResponse &&
					(!urlVideoId ||
						fallbackResponse?.videoDetails?.videoId === urlVideoId)
				? fallbackResponse
				: (liveResponse ?? fallbackResponse);

	const videoId = urlVideoId ?? playerResponse?.videoDetails?.videoId ?? null;
	const rawTitle =
		playerResponse?.videoDetails?.title ||
		document.title.replace(/\s*-\s*YouTube$/iu, "").trim();
	const channelTitle = playerResponse?.videoDetails?.author || "";
	const rawTracks =
		playerResponse?.captions?.playerCaptionsTracklistRenderer
			?.captionTracks ?? [];

	const supported = new Set(supportedLanguages);
	const tracks = [];
	for (const track of rawTracks) {
		const code =
			typeof track?.languageCode === "string" ? track.languageCode : "";
		const primary = code.trim().toLowerCase().split(/[-_]/u)[0];
		if (!supported.has(primary)) continue;
		const label =
			track?.name?.simpleText ??
			(Array.isArray(track?.name?.runs)
				? track.name.runs.map((r) => r?.text ?? "").join("")
				: "") ??
			code;
		tracks.push({
			language: primary,
			languageCode: code,
			kind: track?.kind === "asr" ? "asr" : "manual",
			label: label || code,
		});
	}
	tracks.sort((a, b) => {
		if (a.kind !== b.kind) return a.kind === "manual" ? -1 : 1;
		return a.language.localeCompare(b.language);
	});

	return { videoId, title: rawTitle, channelTitle, tracks };
}

/**
 * Injected into YouTube's MAIN world by the background worker to extract timed
 * caption cues and optional chapters for `requestedLanguage`, using a 4-tier
 * cascade that works even on PO-token (`exp=xpe`) gated videos.
 */
export async function captureYoutubeTranscriptInMainWorld(
	requestedLanguage,
	supportedLanguages,
) {
	const idPattern = /^[A-Za-z0-9_-]{11}$/u;
	const languageLabels = { de: "German", nl: "Dutch" };

	function primaryLang(code) {
		return typeof code === "string"
			? code.trim().toLowerCase().split(/[-_]/u)[0]
			: "";
	}

	function currentVideoId() {
		try {
			const url = new URL(window.location.href);
			const parts = url.pathname.split("/").filter(Boolean);
			if (parts[0] === "watch") {
				const v = url.searchParams.get("v") ?? "";
				if (idPattern.test(v)) return v;
			}
			if (
				(parts[0] === "shorts" ||
					parts[0] === "live" ||
					parts[0] === "embed") &&
				parts[1] &&
				idPattern.test(parts[1])
			) {
				return parts[1];
			}
		} catch {
			// Fall back to player response.
		}
		return null;
	}

	function readActivePlayerState() {
		const player = document.querySelector("#movie_player");
		const live =
			typeof player?.getPlayerResponse === "function"
				? player.getPlayerResponse()
				: null;
		const initial = window.ytInitialPlayerResponse ?? null;
		const urlId = currentVideoId();
		const matchesId = (resp) =>
			resp && (!urlId || resp?.videoDetails?.videoId === urlId);
		const response = matchesId(live)
			? live
			: matchesId(initial)
				? initial
				: (live ?? initial);
		const videoId = urlId ?? response?.videoDetails?.videoId ?? null;
		return { player, response, videoId };
	}

	function trackLabel(track) {
		if (track?.name?.simpleText) return track.name.simpleText;
		if (Array.isArray(track?.name?.runs)) {
			return track.name.runs.map((r) => r?.text ?? "").join("");
		}
		return track?.languageCode ?? "";
	}

	function parseChapterRenderer(renderer) {
		const title =
			renderer?.title?.simpleText ??
			(Array.isArray(renderer?.title?.runs)
				? renderer.title.runs.map((x) => x?.text ?? "").join("")
				: "");
		const startMs = Number(renderer?.timeRangeStartMillis);
		const trimmed = title.trim();
		if (!trimmed || !Number.isFinite(startMs)) return null;
		return { title: trimmed, startMs: Math.max(0, Math.round(startMs)) };
	}

	function collectRendererChapters(dataRoot) {
		if (!dataRoot) return [];
		const chapters = [];
		const stack = [dataRoot];
		let visits = 0;
		while (stack.length > 0 && visits < 25_000) {
			const node = stack.pop();
			visits += 1;
			if (!node || typeof node !== "object") continue;
			if (node.chapterRenderer) {
				const parsed = parseChapterRenderer(node.chapterRenderer);
				if (parsed) chapters.push(parsed);
				continue;
			}
			const children = Array.isArray(node) ? node : Object.values(node);
			for (let i = children.length - 1; i >= 0; i -= 1) {
				stack.push(children[i]);
			}
		}
		if (chapters.length < 2) return [];
		chapters.sort((a, b) => a.startMs - b.startMs);
		return chapters;
	}

	function parseDescriptionChapters(description) {
		if (typeof description !== "string" || !description) return [];
		const descChapters = [];
		const pattern =
			/^\s*(?:[-•*]\s*)?(?:\[)?(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:\])?\s*[-–—:|]?\s+(.+?)\s*$/u;
		for (const line of description.split(/\r?\n/u)) {
			const match = pattern.exec(line);
			if (!match) continue;
			const hours = match[1] ? Number.parseInt(match[1], 10) : 0;
			const minutes = Number.parseInt(match[2] ?? "0", 10);
			const seconds = Number.parseInt(match[3] ?? "0", 10);
			const title = (match[4] ?? "").trim();
			if (minutes >= 60 || seconds >= 60 || !title) continue;
			const startMs = (hours * 3600 + minutes * 60 + seconds) * 1000;
			const prev = descChapters[descChapters.length - 1];
			if (prev && startMs <= prev.startMs) continue;
			descChapters.push({ title, startMs });
		}
		return descChapters.length >= 2 ? descChapters : [];
	}

	function collectChapters(videoId, description) {
		const watchFlexy = document.querySelector("ytd-watch-flexy");
		const liveData = watchFlexy?.data ?? watchFlexy?.__data?.data ?? null;
		const initialMatches =
			window.ytInitialPlayerResponse?.videoDetails?.videoId === videoId;
		const dataRoot =
			liveData ?? (initialMatches ? window.ytInitialData : null);
		const rendererChapters = collectRendererChapters(dataRoot);
		return rendererChapters.length >= 2
			? rendererChapters
			: parseDescriptionChapters(description);
	}

	function parseJson3Cues(trimmed) {
		let data;
		try {
			data = JSON.parse(trimmed);
		} catch {
			return [];
		}
		const events = Array.isArray(data?.events) ? data.events : [];
		const cues = [];
		for (const event of events) {
			if (!Array.isArray(event?.segs)) continue;
			const text = event.segs
				.map((seg) => (typeof seg?.utf8 === "string" ? seg.utf8 : ""))
				.join("")
				.replace(/\s+/gu, " ")
				.trim();
			const startMs = Number(event.tStartMs ?? 0);
			const durMs = Number(event.dDurationMs ?? 0);
			if (!text || !Number.isFinite(startMs)) continue;
			const safeDur = Number.isFinite(durMs) ? durMs : 0;
			cues.push({
				startMs: Math.max(0, Math.round(startMs)),
				endMs: Math.max(0, Math.round(startMs + safeDur)),
				text,
			});
		}
		return cues;
	}

	function parseXmlNodes(nodes, startAttr, durAttr, scaleMs) {
		const cues = [];
		for (const node of nodes) {
			const text = (node.textContent || "").replace(/\s+/gu, " ").trim();
			const startRaw = Number(node.getAttribute(startAttr) ?? 0);
			const durRaw = Number(node.getAttribute(durAttr) ?? 0);
			if (!text || !Number.isFinite(startRaw)) continue;
			const safeDur = Number.isFinite(durRaw) ? durRaw : 0;
			const startMs = Math.max(0, Math.round(startRaw * scaleMs));
			const endMs = Math.max(
				startMs,
				Math.round((startRaw + safeDur) * scaleMs),
			);
			cues.push({ startMs, endMs, text });
		}
		return cues;
	}

	function parseCaptionPayload(rawText) {
		const trimmed = (rawText || "").trim();
		if (!trimmed) return [];
		if (trimmed.startsWith("{")) return parseJson3Cues(trimmed);
		try {
			const doc = new DOMParser().parseFromString(trimmed, "text/xml");
			const textNodes = doc.querySelectorAll("text");
			if (textNodes.length > 0) {
				return parseXmlNodes(textNodes, "start", "dur", 1000);
			}
			return parseXmlNodes(doc.querySelectorAll("p"), "t", "d", 1);
		} catch {
			return [];
		}
	}

	async function fetchCaptionUrl(rawUrl) {
		if (!rawUrl) return [];
		const candidates = [];
		try {
			const parsed = new URL(rawUrl, window.location.origin);
			parsed.searchParams.set("fmt", "json3");
			candidates.push(parsed.toString());
		} catch {
			// Ignore malformed URL.
		}
		candidates.push(rawUrl);

		for (const candidate of candidates) {
			try {
				const response = await fetch(candidate, {
					credentials: "include",
				});
				if (!response.ok) continue;
				const cues = parseCaptionPayload(await response.text());
				if (cues.length > 0) return cues;
			} catch {
				// Try next candidate.
			}
		}
		return [];
	}

	function matchesTimedtextUrl(name, videoId, langCode, primary) {
		if (typeof name !== "string" || !name.includes("/api/timedtext")) {
			return null;
		}
		try {
			const parsed = new URL(name);
			if (parsed.searchParams.get("v") !== videoId) return null;
			const lang = parsed.searchParams.get("lang") || "";
			const sameLang =
				lang.toLowerCase() === langCode.toLowerCase() ||
				primaryLang(lang) === primary;
			return sameLang
				? { url: name, hasPot: parsed.searchParams.has("pot") }
				: null;
		} catch {
			return null;
		}
	}

	function findRecentTimedtextUrl(videoId, langCode, primary) {
		const entries = performance.getEntriesByType("resource");
		let fallback = null;
		for (let i = entries.length - 1; i >= 0; i -= 1) {
			const matched = matchesTimedtextUrl(
				entries[i]?.name,
				videoId,
				langCode,
				primary,
			);
			if (!matched) continue;
			if (matched.hasPot) return matched.url;
			if (!fallback) fallback = matched.url;
		}
		return fallback;
	}

	async function triggerPlayerTimedtextUrl(player, videoId, track, primary) {
		if (!player || typeof player.setOption !== "function") return null;
		let previousTrack = null;
		try {
			previousTrack = player.getOption?.("captions", "track") ?? null;
		} catch {
			previousTrack = null;
		}

		return new Promise((resolve) => {
			let settled = false;
			let observer = null;
			let timer = null;

			function finish(url) {
				if (settled) return;
				settled = true;
				if (timer !== null) clearTimeout(timer);
				try {
					observer?.disconnect();
				} catch {}
				try {
					player.setOption(
						"captions",
						"track",
						previousTrack?.languageCode ? previousTrack : {},
					);
				} catch {}
				resolve(url);
			}

			try {
				observer = new PerformanceObserver((list) => {
					for (const entry of list.getEntries()) {
						const matched = matchesTimedtextUrl(
							entry?.name,
							videoId,
							track.languageCode,
							primary,
						);
						if (matched) {
							finish(matched.url);
							return;
						}
					}
				});
				observer.observe({ type: "resource", buffered: false });
			} catch {
				// Fall back to polling performance entries on timeout.
			}

			timer = setTimeout(() => {
				finish(
					findRecentTimedtextUrl(
						videoId,
						track.languageCode,
						primary,
					),
				);
			}, 2_200);

			try {
				player.loadModule?.("captions");
				player.setOption("captions", "track", {
					languageCode: track.languageCode,
					...(track.vssId ? { vssId: track.vssId } : {}),
				});
			} catch {
				finish(null);
			}
		});
	}

	function findTranscriptParams(root) {
		const stack = [root];
		let visits = 0;
		while (stack.length > 0 && visits < 25_000) {
			const node = stack.pop();
			visits += 1;
			if (!node || typeof node !== "object") continue;
			if (typeof node.getTranscriptEndpoint?.params === "string") {
				return node.getTranscriptEndpoint.params;
			}
			const children = Array.isArray(node) ? node : Object.values(node);
			for (const child of children) stack.push(child);
		}
		return null;
	}

	function parseTranscriptSegment(seg) {
		const startMs = Number(seg.startMs ?? 0);
		const endMs = Number(seg.endMs ?? startMs);
		const runs = seg.snippet?.runs;
		const text = Array.isArray(runs)
			? runs
					.map((r) => (typeof r?.text === "string" ? r.text : ""))
					.join("")
					.replace(/\s+/gu, " ")
					.trim()
			: "";
		if (!text || !Number.isFinite(startMs)) return null;
		return {
			startMs: Math.max(0, Math.round(startMs)),
			endMs: Math.max(
				0,
				Math.round(Number.isFinite(endMs) ? endMs : startMs),
			),
			text,
		};
	}

	function collectTranscriptCues(root) {
		const cues = [];
		const walk = [root];
		let seen = 0;
		while (walk.length > 0 && seen < 50_000) {
			const current = walk.pop();
			seen += 1;
			if (!current || typeof current !== "object") continue;
			if (current.transcriptSegmentRenderer) {
				const parsed = parseTranscriptSegment(
					current.transcriptSegmentRenderer,
				);
				if (parsed) cues.push(parsed);
				continue;
			}
			const children = Array.isArray(current)
				? current
				: Object.values(current);
			for (let i = children.length - 1; i >= 0; i -= 1) {
				walk.push(children[i]);
			}
		}
		return cues;
	}

	async function fetchViaInnertubeTranscript(videoId) {
		const apiKey = window.ytcfg?.get?.("INNERTUBE_API_KEY");
		const context = window.ytcfg?.get?.("INNERTUBE_CONTEXT");
		if (!apiKey || !context) return [];
		const watchFlexy = document.querySelector("ytd-watch-flexy");
		const liveData = watchFlexy?.data ?? watchFlexy?.__data?.data ?? null;
		const initialMatches =
			window.ytInitialPlayerResponse?.videoDetails?.videoId === videoId;
		const dataRoot =
			liveData ?? (initialMatches ? window.ytInitialData : null);
		if (!dataRoot) return [];
		const params = findTranscriptParams(dataRoot);
		if (!params) return [];
		try {
			const response = await fetch(
				`https://www.youtube.com/youtubei/v1/get_transcript?key=${encodeURIComponent(apiKey)}`,
				{
					method: "POST",
					credentials: "include",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ context, params }),
				},
			);
			return response.ok
				? collectTranscriptCues(await response.json())
				: [];
		} catch {
			return [];
		}
	}

	function selectCaptionTrack(rawTracks) {
		const matching = rawTracks
			.filter((t) => primaryLang(t?.languageCode) === requestedLanguage)
			.sort(
				(a, b) =>
					(a?.kind === "asr" ? 1 : 0) - (b?.kind === "asr" ? 1 : 0),
			);
		if (matching[0]) return { ok: true, track: matching[0] };
		const other = rawTracks
			.map((t) => primaryLang(t?.languageCode))
			.find(
				(lang) =>
					supportedLanguages.includes(lang) &&
					lang !== requestedLanguage,
			);
		if (other) {
			return {
				ok: false,
				message: `No ${languageLabels[requestedLanguage] ?? requestedLanguage} captions found on this video — ${languageLabels[other] ?? other} captions are available. Switch Language and try again.`,
			};
		}
		return {
			ok: false,
			message:
				"This YouTube video does not have German or Dutch captions available.",
		};
	}

	const {
		player,
		response: playerResponse,
		videoId,
	} = readActivePlayerState();
	if (!videoId || !idPattern.test(videoId)) {
		return {
			ok: false,
			message: "Could not identify the active YouTube video.",
		};
	}

	const rawTracks =
		playerResponse?.captions?.playerCaptionsTracklistRenderer
			?.captionTracks ?? [];
	const selected = selectCaptionTrack(rawTracks);
	if (!selected.ok) return selected;
	const chosenTrack = selected.track;

	let cues = [];
	const existingUrl = findRecentTimedtextUrl(
		videoId,
		chosenTrack.languageCode,
		requestedLanguage,
	);
	if (existingUrl) cues = await fetchCaptionUrl(existingUrl);
	if (cues.length === 0 && typeof chosenTrack.baseUrl === "string") {
		cues = await fetchCaptionUrl(chosenTrack.baseUrl);
	}
	if (cues.length === 0) {
		const triggered = await triggerPlayerTimedtextUrl(
			player,
			videoId,
			chosenTrack,
			requestedLanguage,
		);
		if (triggered) cues = await fetchCaptionUrl(triggered);
	}
	if (cues.length === 0) cues = await fetchViaInnertubeTranscript(videoId);
	if (cues.length === 0) {
		return {
			ok: false,
			message:
				"YouTube withheld the caption track. Turn on CC (subtitles) on the video player for a second, then click Send again.",
		};
	}

	const title =
		playerResponse?.videoDetails?.title ||
		document.title.replace(/\s*-\s*YouTube$/iu, "").trim();
	const lengthSec = Number(playerResponse?.videoDetails?.lengthSeconds);
	const durationMs =
		Number.isFinite(lengthSec) && lengthSec > 0
			? Math.round(lengthSec * 1000)
			: undefined;
	const chapters = collectChapters(
		videoId,
		playerResponse?.videoDetails?.shortDescription,
	);
	return {
		ok: true,
		videoId,
		url: `https://www.youtube.com/watch?v=${videoId}`,
		title,
		channelTitle: playerResponse?.videoDetails?.author || "",
		durationMs,
		chapters,
		language: requestedLanguage,
		captionTrack: trackLabel(chosenTrack),
		cues,
	};
}
