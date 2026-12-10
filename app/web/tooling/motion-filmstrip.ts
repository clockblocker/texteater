/**
 * Renders captured Motion Workbench keyframes and automated glitch badges into
 * a labeled 2x PNG contact sheet inside headless Chromium (zero extra deps).
 */

import type { Browser } from "playwright";
import type { MotionAuditResult, MotionGlitch } from "./motion-analyzer";

export type KeyframeShot = {
	readonly index: number;
	readonly stepId: string;
	readonly stepLabel: string;
	readonly stepOffsetMs: number;
	readonly absoluteMs: number;
	readonly dataUrl: string;
};

function escapeHtml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

function statusBadgeFor(audit: MotionAuditResult): {
	readonly statusClass: string;
	readonly statusText: string;
} {
	if (audit.errors > 0) {
		const warnPart = audit.warnings > 0 ? `, ${audit.warnings} warn` : "";
		return {
			statusClass: "error",
			statusText: `FAIL · ${audit.errors} error${audit.errors === 1 ? "" : "s"}${warnPart}`,
		};
	}
	if (audit.warnings > 0) {
		return {
			statusClass: "warn",
			statusText: `WARN · ${audit.warnings} warning${audit.warnings === 1 ? "" : "s"}`,
		};
	}
	return { statusClass: "pass", statusText: "PASS · 0 glitches" };
}

export async function renderFilmstripPng(
	browser: Browser,
	params: {
		readonly title: string;
		readonly subtitle: string;
		readonly theme: "dark" | "light";
		readonly shots: readonly KeyframeShot[];
		readonly audit: MotionAuditResult;
	},
): Promise<Buffer> {
	const page = await browser.newPage({
		viewport: { width: 1280, height: 900 },
		deviceScaleFactor: 2,
	});
	try {
		const isDark = params.theme === "dark";
		const bg = isDark ? "#111214" : "#f5f5f4";
		const cardBg = isDark ? "#18191c" : "#ffffff";
		const border = isDark ? "#2a2c32" : "#e2e2e0";
		const text = isDark ? "#ececec" : "#18181b";
		const muted = isDark ? "#9ca3af" : "#6b7280";

		const glitchForShot = (shot: KeyframeShot): MotionGlitch | undefined =>
			params.audit.glitches.find(
				(g) =>
					g.step === shot.stepId &&
					Math.abs(g.tMs - shot.absoluteMs) <= 130,
			);

		const tilesHtml = params.shots
			.map((shot) => {
				const hit = glitchForShot(shot);
				const badge = hit
					? `<span class="badge ${hit.severity}">${escapeHtml(hit.kind)}</span>`
					: "";
				const borderStyle = hit
					? hit.severity === "error"
						? "border-color:#ef4444; box-shadow:0 0 0 1px rgba(239,68,68,0.45);"
						: "border-color:#f59e0b; box-shadow:0 0 0 1px rgba(245,158,11,0.4);"
					: "";
				return `<div class="tile" style="${borderStyle}">
					<div class="tile-head">
						<span class="tile-label">#${shot.index + 1} · ${escapeHtml(shot.stepLabel)}</span>
						<span class="tile-time">+${Math.round(shot.stepOffsetMs)}ms <span class="abs">(${Math.round(shot.absoluteMs)}ms)</span> ${badge}</span>
					</div>
					<div class="tile-img-wrap"><img src="${shot.dataUrl}" /></div>
				</div>`;
			})
			.join("");

		const glitchesHtml =
			params.audit.glitches.length > 0
				? `<div class="glitches">
					<div class="glitches-title">Detected Glitches (${params.audit.errors} errors, ${params.audit.warnings} warnings)</div>
					${params.audit.glitches
						.map(
							(g) => `<div class="glitch-row ${g.severity}">
							<span class="badge ${g.severity}">${escapeHtml(g.kind)}</span>
							<span class="glitch-meta">t=${Math.round(g.tMs)}ms · ${escapeHtml(g.step)} · <code>${escapeHtml(g.selector)}</code></span>
							<span class="glitch-msg">${escapeHtml(g.summary)}</span>
						</div>`,
						)
						.join("")}
				</div>`
				: `<div class="glitches clean">All automated checks passed — 0 ghost swaps, 0 abrupt pops, max anchor shift ${params.audit.maxAnchorShiftPx}px, max sibling jitter ${params.audit.maxSiblingJitterPx}px.</div>`;

		const { statusClass, statusText } = statusBadgeFor(params.audit);

		await page.setContent(`<!doctype html>
<html>
<head>
<style>
	* { box-sizing: border-box; margin: 0; padding: 0; }
	body { background: ${bg}; color: ${text}; font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, sans-serif; padding: 20px; width: 1240px; }
	.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; gap: 16px; }
	.title { font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }
	.subtitle { font-size: 12px; color: ${muted}; margin-top: 2px; font-variant-numeric: tabular-nums; }
	.status { font-size: 12px; font-weight: 600; padding: 5px 12px; border-radius: 999px; white-space: nowrap; }
	.status.pass { background: rgba(16,185,129,0.16); color: #34d399; border: 1px solid rgba(16,185,129,0.35); }
	.status.warn { background: rgba(245,158,11,0.16); color: #fbbf24; border: 1px solid rgba(245,158,11,0.35); }
	.status.error { background: rgba(239,68,68,0.16); color: #f87171; border: 1px solid rgba(239,68,68,0.4); }
	.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
	.tile { background: ${cardBg}; border: 1px solid ${border}; border-radius: 10px; overflow: hidden; }
	.tile-head { display: flex; justify-content: space-between; align-items: center; padding: 7px 10px; border-bottom: 1px solid ${border}; font-size: 11px; gap: 8px; }
	.tile-label { font-weight: 600; }
	.tile-time { color: ${muted}; font-variant-numeric: tabular-nums; display: inline-flex; align-items: center; gap: 6px; }
	.tile-time .abs { opacity: 0.7; }
	.tile-img-wrap { padding: 6px; display: flex; justify-content: center; }
	.tile img { max-width: 100%; height: auto; display: block; border-radius: 6px; }
	.badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.03em; }
	.badge.error { background: rgba(239,68,68,0.2); color: #f87171; }
	.badge.warn { background: rgba(245,158,11,0.2); color: #fbbf24; }
	.glitches { margin-top: 14px; background: ${cardBg}; border: 1px solid ${border}; border-radius: 10px; padding: 12px 14px; font-size: 11.5px; }
	.glitches.clean { color: #34d399; border-color: rgba(16,185,129,0.3); }
	.glitches-title { font-weight: 600; margin-bottom: 8px; }
	.glitch-row { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; padding: 4px 0; border-top: 1px solid ${border}; }
	.glitch-row:first-of-type { border-top: none; }
	.glitch-meta { color: ${muted}; font-variant-numeric: tabular-nums; }
	.glitch-meta code { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 11px; color: ${text}; }
</style>
</head>
<body>
	<div id="sheet">
		<div class="header">
			<div>
				<div class="title">${escapeHtml(params.title)}</div>
				<div class="subtitle">${escapeHtml(params.subtitle)}</div>
			</div>
			<div class="status ${statusClass}">${escapeHtml(statusText)}</div>
		</div>
		<div class="grid">${tilesHtml}</div>
		${glitchesHtml}
	</div>
</body>
</html>`);
		const sheet = page.locator("#sheet");
		return await sheet.screenshot({ type: "png" });
	} finally {
		await page.close();
	}
}
