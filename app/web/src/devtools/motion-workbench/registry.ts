import {
	folioRequestEdgesScene,
	folioRequestScene,
} from "./scenes/folio-request-scene";
import type { MotionSceneDefinition, MotionSceneMeta } from "./types";

export const MOTION_SCENES: readonly MotionSceneDefinition[] = [
	folioRequestScene,
	folioRequestEdgesScene,
];

export function findMotionScene(id: string | undefined): MotionSceneDefinition {
	if (id) {
		const match = MOTION_SCENES.find((scene) => scene.id === id);
		if (match) return match;
	}
	const first = MOTION_SCENES[0];
	if (!first) {
		throw new Error("Motion workbench requires at least one scene.");
	}
	return first;
}

export function motionSceneMetas(): readonly MotionSceneMeta[] {
	return MOTION_SCENES.map(({ Component: _component, ...meta }) => meta);
}
