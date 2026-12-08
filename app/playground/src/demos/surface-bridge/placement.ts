/**
 * Floating Deck placement beside the clicked sentence for single-Deck mode.
 */

export type Box = {
	readonly start: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
};

export type Scene = {
	readonly view: { readonly width: number; readonly height: number };
	readonly word: Box;
	readonly lines: readonly Box[];
	readonly column: Box;
	readonly stack: { readonly width: number; readonly height: number };
	readonly scrollRoom: { readonly back: number; readonly forward: number };
};

export type Placement = {
	readonly box: Box;
	readonly maxHeight: number;
	readonly where: string;
	readonly scrollBy: number;
};

const margin = 8;
const gap = 8;
const minSideWidth = 280;
const minStackHeight = 96;

const bottomOf = (box: Box) => box.top + box.height;
const endOf = (box: Box) => box.start + box.width;
const clamp = (value: number, low: number, high: number) =>
	Math.min(Math.max(value, low), Math.max(low, high));

function bounds(boxes: readonly Box[]): Box {
	const top = Math.min(...boxes.map((box) => box.top));
	const start = Math.min(...boxes.map((box) => box.start));
	return {
		start,
		top,
		width: Math.max(...boxes.map(endOf)) - start,
		height: Math.max(...boxes.map(bottomOf)) - top,
	};
}

export function placeBeside(scene: Scene): Placement {
	const sentence = bounds(
		scene.lines.length > 0 ? scene.lines : [scene.word],
	);
	const { view, stack, column } = scene;
	const endRoom = view.width - margin - (endOf(column) + gap);
	const startRoom = column.start - gap - margin;

	if (Math.max(endRoom, startRoom) >= minSideWidth) {
		const atEnd = endRoom >= startRoom;
		const width = Math.min(stack.width, atEnd ? endRoom : startRoom);
		const maxHeight = view.height - 2 * margin;
		const height = Math.min(stack.height, maxHeight);
		return {
			box: {
				start: atEnd ? endOf(column) + gap : column.start - gap - width,
				top: clamp(
					scene.word.top - 12,
					margin,
					view.height - margin - height,
				),
				width,
				height,
			},
			maxHeight,
			where: atEnd
				? "beside the sentence, end side"
				: "beside the sentence, start side",
			scrollBy: 0,
		};
	}

	const width = Math.min(stack.width, view.width - 2 * margin);
	const start = clamp(scene.word.start, margin, view.width - margin - width);
	const below = view.height - margin - (bottomOf(sentence) + gap);
	const above = sentence.top - gap - margin;

	const placeBelow = (
		maxHeight: number,
		scrollBy = 0,
		where = "below the sentence",
	) => {
		const height = Math.min(stack.height, maxHeight);
		return {
			box: {
				start,
				top: Math.min(
					bottomOf(sentence) + gap - scrollBy,
					view.height - margin - height,
				),
				width,
				height,
			},
			maxHeight,
			where,
			scrollBy,
		};
	};
	const placeAbove = (maxHeight: number) => {
		const height = Math.min(stack.height, maxHeight);
		return {
			box: {
				start,
				top: Math.max(sentence.top - gap - height, margin),
				width,
				height,
			},
			maxHeight,
			where: "above the sentence",
			scrollBy: 0,
		};
	};

	if (stack.height <= below) return placeBelow(below);
	if (stack.height <= above) return placeAbove(above);

	const scrollBy = clamp(
		sentence.top - margin,
		-scene.scrollRoom.back,
		scene.scrollRoom.forward,
	);
	const belowAfter = below + scrollBy;
	if (scrollBy !== 0 && belowAfter > Math.max(below, above))
		return placeBelow(
			Math.max(belowAfter, minStackHeight),
			scrollBy,
			"below the sentence, text scrolled",
		);
	return below >= above
		? placeBelow(Math.max(below, minStackHeight))
		: placeAbove(Math.max(above, minStackHeight));
}
