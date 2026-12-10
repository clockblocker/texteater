import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { findMotionScene, MOTION_SCENES, motionSceneMetas } from "./registry";

type WorkbenchConfig = {
	readonly sceneId: string | undefined;
	readonly theme: "dark" | "light";
	readonly dir: "ltr" | "rtl";
	readonly bare: boolean;
	readonly initialStep: string | undefined;
	readonly speed: number;
};

function parseWorkbenchUrl(): WorkbenchConfig {
	const params = new URLSearchParams(window.location.search);
	const pathParts = window.location.pathname
		.replace(/^\/__motion\/?/, "")
		.split("/")
		.filter(Boolean);
	const theme = params.get("theme") === "light" ? "light" : "dark";
	const dir = params.get("dir") === "rtl" ? "rtl" : "ltr";
	const bare = params.get("chrome") === "bare";
	const speedRaw = Number(params.get("speed") ?? "1");
	const speed =
		Number.isFinite(speedRaw) && speedRaw > 0 && speedRaw <= 2
			? speedRaw
			: 1;
	return {
		sceneId: pathParts[0] || params.get("scene") || undefined,
		theme,
		dir,
		bare,
		initialStep: params.get("step") ?? undefined,
		speed,
	};
}

function applyDocumentTheme(theme: "dark" | "light") {
	document.documentElement.classList.toggle("dark", theme === "dark");
	document.documentElement.dataset.theme =
		theme === "dark" ? "slate" : "crisp";
}

function applyPlaybackRate(rate: number) {
	for (const animation of document.getAnimations()) {
		try {
			animation.playbackRate = rate;
		} catch {
			// Ignore immutable animations.
		}
	}
}

/**
 * DEV-only Motion Workbench stage (`/ __motion/<scene>`).
 * - `?chrome=bare` renders ONLY the evaluated component surface (used by CLI
 *   filmstrip & telemetry capture).
 * - Default interactive mode adds a quiet floating control bar below the stage
 *   for Play/Replay, slow-motion (`0.25x / 0.5x / 1x`), step scrubbing, theme,
 *   LTR/RTL, and optional bounding-box guides.
 */
export function MotionWorkbenchApp() {
	const initial = useMemo(() => parseWorkbenchUrl(), []);
	const [sceneId, setSceneId] = useState(
		() => findMotionScene(initial.sceneId).id,
	);
	const scene = useMemo(() => findMotionScene(sceneId), [sceneId]);
	const [activeStep, setActiveStep] = useState(() => {
		const candidate = initial.initialStep;
		if (candidate && scene.steps.some((step) => step.id === candidate)) {
			return candidate;
		}
		return scene.steps[0]?.id ?? "idle";
	});
	const [runNonce, setRunNonce] = useState(0);
	const [theme, setTheme] = useState<"dark" | "light">(initial.theme);
	const [dir, setDir] = useState<"ltr" | "rtl">(initial.dir);
	const [speed, setSpeed] = useState(initial.speed);
	const [showBounds, setShowBounds] = useState(false);
	const [playing, setPlaying] = useState(false);
	const activeStepRef = useRef(activeStep);
	activeStepRef.current = activeStep;
	const speedRef = useRef(speed);
	speedRef.current = speed;

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- syncs root theme tokens to match selected workbench palette
	useEffect(() => {
		applyDocumentTheme(theme);
	}, [theme]);

	// Keep Web Animations playbackRate synced when slow-motion is toggled.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- syncs active document animations to selected slow-motion speed
	useEffect(() => {
		applyPlaybackRate(speed);
		if (speed === 1) return;
		const timer = window.setInterval(() => applyPlaybackRate(speed), 60);
		return () => window.clearInterval(timer);
	}, [speed]);

	const handleSetStep = useCallback((nextStep: string) => {
		if (nextStep === activeStepRef.current) {
			setRunNonce((n) => n + 1);
		} else {
			setActiveStep(nextStep);
		}
	}, []);

	// Expose deterministic handle on window for Playwright CLI automation.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- exposes workbench controller on window for Playwright CLI capture
	useEffect(() => {
		window.__MOTION_WORKBENCH__ = {
			scenes: motionSceneMetas(),
			currentSceneId: scene.id,
			getStep: () => activeStepRef.current,
			setStep: handleSetStep,
			setPlaybackRate: (rate: number) => {
				setSpeed(rate);
				applyPlaybackRate(rate);
			},
		};
		return () => {
			delete window.__MOTION_WORKBENCH__;
		};
	}, [scene.id, handleSetStep]);

	// Interactive autoplay across all steps when the human clicks Play.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- drives timed step sequence during interactive playback
	useEffect(() => {
		if (!playing) return;
		const currentIndex = scene.steps.findIndex(
			(step) => step.id === activeStep,
		);
		const currentStep = scene.steps[currentIndex];
		if (!currentStep) {
			setPlaying(false);
			return;
		}
		const nextStep = scene.steps[currentIndex + 1];
		const waitMs = Math.round(currentStep.settleMs / speedRef.current);
		const timer = window.setTimeout(() => {
			if (nextStep) {
				setActiveStep(nextStep.id);
			} else {
				setPlaying(false);
			}
		}, waitMs);
		return () => window.clearTimeout(timer);
	}, [playing, activeStep, scene.steps]);

	const SceneComponent = scene.Component;

	const selectScene = (nextId: string) => {
		const next = findMotionScene(nextId);
		setPlaying(false);
		setSceneId(next.id);
		setActiveStep(next.steps[0]?.id ?? "idle");
		setRunNonce((n) => n + 1);
		window.history.replaceState(
			null,
			"",
			`/__motion/${next.id}${window.location.search}`,
		);
	};

	const replayAll = () => {
		setPlaying(false);
		setActiveStep(scene.steps[0]?.id ?? "idle");
		setRunNonce((n) => n + 1);
		window.setTimeout(() => setPlaying(true), 40);
	};

	if (initial.bare) {
		return (
			<div className="flex min-h-dvh items-start justify-center bg-paper p-6 text-ink">
				<SceneComponent
					key={`${scene.id}:${runNonce}`}
					activeStep={activeStep}
					dir={dir}
					onStepChange={setActiveStep}
				/>
			</div>
		);
	}

	return (
		<div className="flex min-h-dvh flex-col bg-canvas text-ink">
			<main className="flex flex-1 flex-col items-center justify-center p-6">
				<div
					className={`w-full max-w-[44rem] rounded-2xl border border-hairline bg-paper shadow-sm ${
						showBounds
							? "[&_[data-slot]]:outline [&_[data-slot]]:outline-1 [&_[data-slot]]:outline-primary/40 [&_[data-motion-anchor]]:outline [&_[data-motion-anchor]]:outline-1 [&_[data-motion-anchor]]:outline-accent-emerald/60"
							: ""
					}`}
				>
					<SceneComponent
						key={`${scene.id}:${runNonce}`}
						activeStep={activeStep}
						dir={dir}
						onStepChange={setActiveStep}
					/>
				</div>
			</main>

			<aside
				aria-label="Motion Workbench Controls"
				className="sticky bottom-0 border-t border-hairline bg-paper-elevated/95 px-4 py-3 font-sans text-xs backdrop-blur-xs"
			>
				<div className="mx-auto flex max-w-[56rem] flex-wrap items-center justify-between gap-3">
					<div className="flex flex-wrap items-center gap-2">
						<select
							aria-label="Scene"
							value={scene.id}
							onChange={(event) =>
								selectScene(event.target.value)
							}
							className="rounded-md border border-border-pill bg-paper px-2.5 py-1 text-xs font-medium text-ink"
						>
							{MOTION_SCENES.map((item) => (
								<option key={item.id} value={item.id}>
									{item.title}
								</option>
							))}
						</select>

						<button
							type="button"
							onClick={replayAll}
							className="cursor-pointer rounded-full border border-border-pill bg-paper px-3 py-1 font-medium text-ink hover:bg-surface-hover"
						>
							{playing ? "Restart" : "Play sequence"}
						</button>

						<div className="inline-flex items-center rounded-full border border-hairline bg-paper p-0.5">
							{scene.steps.map((step) => (
								<button
									key={step.id}
									type="button"
									onClick={() => {
										setPlaying(false);
										handleSetStep(step.id);
									}}
									className={`cursor-pointer rounded-full px-2.5 py-0.5 transition-colors ${
										activeStep === step.id
											? "bg-primary/15 font-medium text-ink"
											: "text-ink-muted hover:text-ink"
									}`}
								>
									{step.label}
								</button>
							))}
						</div>
					</div>

					<div className="flex flex-wrap items-center gap-2">
						<div className="inline-flex items-center rounded-full border border-hairline bg-paper p-0.5">
							{[0.25, 0.5, 1].map((rate) => (
								<button
									key={rate}
									type="button"
									onClick={() => setSpeed(rate)}
									className={`cursor-pointer rounded-full px-2 py-0.5 tabular-nums ${
										speed === rate
											? "bg-primary/15 font-medium text-ink"
											: "text-ink-muted hover:text-ink"
									}`}
								>
									{rate}×
								</button>
							))}
						</div>

						<button
							type="button"
							onClick={() =>
								setTheme((t) =>
									t === "dark" ? "light" : "dark",
								)
							}
							className="cursor-pointer rounded-full border border-hairline bg-paper px-2.5 py-1 text-ink-soft hover:text-ink"
						>
							{theme === "dark" ? "Dark" : "Light"}
						</button>

						<button
							type="button"
							onClick={() =>
								setDir((d) => (d === "ltr" ? "rtl" : "ltr"))
							}
							className="cursor-pointer rounded-full border border-hairline bg-paper px-2.5 py-1 uppercase text-ink-soft hover:text-ink"
						>
							{dir}
						</button>

						<button
							type="button"
							onClick={() => setShowBounds((v) => !v)}
							className={`cursor-pointer rounded-full border px-2.5 py-1 ${
								showBounds
									? "border-primary/40 bg-primary/10 text-ink"
									: "border-hairline bg-paper text-ink-soft hover:text-ink"
							}`}
						>
							Bounds
						</button>
					</div>
				</div>
			</aside>
		</div>
	);
}
