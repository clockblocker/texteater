/**
 * Ephemeral Vite dev server management and in-page 60fps rAF telemetry sampler
 * for the Motion Workbench CLI.
 */

import { createServer } from "node:net";
import type { Page } from "playwright";
import type { MotionFrame } from "./motion-analyzer";

export function findFreePort(): Promise<number> {
	return new Promise((resolvePort, rejectPort) => {
		const server = createServer();
		server.unref();
		server.on("error", rejectPort);
		server.listen(0, "127.0.0.1", () => {
			const address = server.address();
			if (!address || typeof address === "string") {
				server.close();
				rejectPort(new Error("Could not allocate local port."));
				return;
			}
			const { port } = address;
			server.close((err) => {
				if (err) rejectPort(err);
				else resolvePort(port);
			});
		});
	});
}

async function waitForHttp(url: string, timeoutMs = 20_000): Promise<void> {
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		try {
			const res = await fetch(url);
			if (res.ok) return;
		} catch {
			// Server still starting.
		}
		await Bun.sleep(100);
	}
	throw new Error(`Timed out waiting for Vite server at ${url}`);
}

export async function startViteServer(appDir: string, port: number) {
	const child = Bun.spawn(
		[
			"bun",
			"run",
			"vite",
			"--host",
			"127.0.0.1",
			"--port",
			String(port),
			"--strictPort",
		],
		{
			cwd: appDir,
			env: { ...process.env, TF_WEB_E2E: "1" },
			stdout: "pipe",
			stderr: "pipe",
		},
	);
	const baseUrl = `http://127.0.0.1:${port}`;
	try {
		await waitForHttp(`${baseUrl}/__motion`);
	} catch (error) {
		child.kill();
		throw error;
	}
	return {
		baseUrl,
		stop: async () => {
			child.kill();
			await child.exited;
		},
	};
}

export async function installTelemetrySampler(
	page: Page,
	selectors: readonly string[],
	initialStep: string,
): Promise<void> {
	await page.evaluate(
		({ selectorList, stepId }) => {
			const win = window as unknown as {
				__MW_SAMPLER__?: {
					setStep: (step: string) => void;
					getNow: () => number;
					stop: () => MotionFrame[];
				};
			};
			const frames: MotionFrame[] = [];
			let currentStep = stepId;
			let running = true;
			const startedAt = performance.now();

			const iconFingerprint = (el: Element): string => {
				const svgs = el.querySelectorAll("svg");
				if (svgs.length === 0) return "";
				const parts: string[] = [];
				for (const svg of svgs) {
					const opacity = Number.parseFloat(
						getComputedStyle(svg).opacity || "1",
					);
					if (opacity <= 0.05) continue;
					const shapes = svg.querySelectorAll(
						"path, circle, line, polyline, rect",
					);
					const sig = Array.from(shapes)
						.map(
							(node) =>
								node.getAttribute("d") ??
								node.getAttribute("cx") ??
								node.getAttribute("points") ??
								node.tagName,
						)
						.join("|");
					parts.push(sig);
				}
				return parts.join("::");
			};

			const keyframePropsOf = (
				effect: KeyframeEffect | null,
			): string[] => {
				if (!effect || typeof effect.getKeyframes !== "function") {
					return [];
				}
				const ignored = new Set([
					"offset",
					"computedOffset",
					"easing",
					"composite",
				]);
				const props = new Set<string>();
				for (const kf of effect.getKeyframes()) {
					for (const key of Object.keys(kf)) {
						if (ignored.has(key)) continue;
						props.add(
							key.replace(
								/[A-Z]/g,
								(ch) => `-${ch.toLowerCase()}`,
							),
						);
					}
				}
				return [...props];
			};

			const animationList = (el: Element) => {
				if (typeof el.getAnimations !== "function") return [];
				return el.getAnimations().map((anim) => {
					const effect = anim.effect as KeyframeEffect | null;
					const props = new Set(keyframePropsOf(effect));
					const cssAnim = anim as CSSAnimation & CSSTransition;
					const name =
						cssAnim.animationName ??
						cssAnim.transitionProperty ??
						"web-animation";
					if (cssAnim.transitionProperty) {
						props.add(cssAnim.transitionProperty);
					}
					const rawIterations =
						effect?.getComputedTiming()?.iterations ?? 1;
					return {
						name,
						properties: [...props],
						playState: anim.playState,
						iterations:
							rawIterations === Number.POSITIVE_INFINITY
								? ("Infinity" as const)
								: Number(rawIterations),
					};
				});
			};

			const sampleNow = () => {
				const elements: Record<
					string,
					MotionFrame["elements"][string]
				> = {};
				for (const sel of selectorList) {
					const el = document.querySelector(sel);
					if (!el) {
						elements[sel] = {
							selector: sel,
							slot: null,
							parentSelector: null,
							present: false,
							x: 0,
							y: 0,
							width: 0,
							height: 0,
							opacity: 0,
							transform: "none",
							visibility: "hidden",
							text: "",
							iconSignature: "",
							animations: [],
						};
						continue;
					}
					const rect = el.getBoundingClientRect();
					const style = getComputedStyle(el);
					elements[sel] = {
						selector: sel,
						slot: el.getAttribute("data-slot"),
						parentSelector:
							el.parentElement?.getAttribute("data-slot") ?? null,
						present: true,
						x: rect.x,
						y: rect.y,
						width: rect.width,
						height: rect.height,
						opacity: Number.parseFloat(style.opacity || "1"),
						transform: style.transform,
						visibility: style.visibility,
						text: (el.textContent ?? "")
							.trim()
							.replace(/\s+/g, " "),
						iconSignature: iconFingerprint(el),
						animations: animationList(el),
					};
				}
				frames.push({
					tMs: performance.now() - startedAt,
					step: currentStep,
					elements,
				});
			};

			const tick = () => {
				if (!running) return;
				sampleNow();
				requestAnimationFrame(tick);
			};
			sampleNow();
			requestAnimationFrame(tick);

			win.__MW_SAMPLER__ = {
				setStep: (step: string) => {
					currentStep = step;
					sampleNow();
				},
				getNow: () => performance.now() - startedAt,
				stop: () => {
					running = false;
					sampleNow();
					return frames;
				},
			};
		},
		{ selectorList: selectors, stepId: initialStep },
	);
}
