import type { ComponentType } from "react";

export type MotionSceneStep = {
	readonly id: string;
	readonly label: string;
	readonly description: string;
	/**
	 * Relative millisecond offsets after entering this step at which the CLI
	 * snaps visual filmstrip frames. High-frequency rAF telemetry runs
	 * continuously across the entire step up to `settleMs`.
	 */
	readonly captureMs: readonly number[];
	/** Total duration (ms) to observe this step before advancing to the next. */
	readonly settleMs: number;
};

export type MotionSceneProps = {
	readonly activeStep: string;
	readonly dir: "ltr" | "rtl";
	readonly onStepChange: (stepId: string) => void;
};

export type MotionSceneDefinition = {
	readonly id: string;
	readonly title: string;
	readonly description: string;
	readonly viewport: { readonly width: number; readonly height: number };
	readonly stageSelector: string;
	readonly watchSelectors: readonly string[];
	readonly anchorSelectors?: readonly string[];
	readonly allowPopSelectors?: readonly string[];
	readonly ignoreJitterSelectors?: readonly string[];
	readonly steps: readonly MotionSceneStep[];
	readonly Component: ComponentType<MotionSceneProps>;
};

export type MotionSceneMeta = Omit<MotionSceneDefinition, "Component">;

export type MotionWorkbenchHandle = {
	readonly scenes: readonly MotionSceneMeta[];
	readonly currentSceneId: string;
	readonly getStep: () => string;
	readonly setStep: (stepId: string) => void;
	readonly setPlaybackRate: (rate: number) => void;
};

declare global {
	interface Window {
		__MOTION_WORKBENCH__?: MotionWorkbenchHandle;
	}
}
