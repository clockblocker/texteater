import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "../utils";
import { linkToneClasses } from "./link-tone";

/**
 * Two independent axes describe a word in running text.
 *
 * `tone` is what the dictionary knows about it. It sets the colour and the
 * hairline thickness its preview underline takes. Idle words carry no rule at
 * all; colour alone marks them. A resolving word keeps crisp regular ink and
 * adds a calm delayed opacity breath (`word-resolving`) without painting any
 * background fill. A word whose resolution failed for good is dead text:
 * unknown ink, no rule, no pointer, whatever the interaction says.
 *
 * `interaction` is what the reader is doing with it, orthogonal to resolution
 * progress. Previewed (hover or focus) draws the tone's hairline rule;
 * pressed locks a crisp solid rule on pointer-down so split units acknowledge
 * a tap on frame 0; selected holds that unbroken `currentColor` rule across
 * pending lookup, active resolution, and the settled Deck with zero background
 * box. `hover` lets CSS `:hover` and `:focus-visible` draw the previewed rule
 * where no React state tracks it.
 */
const readerSegmentVariants = cva(
	"relative cursor-pointer appearance-none rounded-[3px] border-0 bg-transparent p-0 font-[inherit] tracking-[inherit] text-[inherit] leading-[inherit] underline-offset-[0.18em] transition-[color,border-color,outline-color,text-decoration-color,opacity,scale] duration-150 ease-out before:absolute before:inset-x-0 before:-inset-y-[0.2em] active:scale-[0.975] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-link disabled:cursor-wait",
	{
		variants: {
			tone: {
				plain: "decoration-current/40 decoration-[0.06em]",
				unknown:
					"text-word-unknown decoration-current/40 decoration-[0.06em]",
				resolving:
					"text-word-unknown decoration-current/40 decoration-[0.06em]",
				known: "text-link decoration-current/40 decoration-[0.06em]",
				shadow: "text-word-shadow decoration-current/40 decoration-[0.06em]",
				failed: "text-word-unknown cursor-default active:scale-100 disabled:cursor-default",
			},
			gender: {
				Fem: "",
				Masc: "",
				Neut: "",
				Com: "",
			},
			interaction: {
				idle: "",
				previewed: "underline",
				pressed:
					"underline decoration-current decoration-[0.11em] underline-offset-[0.22em] [text-decoration-skip-ink:none]",
				selected:
					"underline decoration-current decoration-[0.12em] underline-offset-[0.22em] [text-decoration-skip-ink:none]",
				hover: "[@media(hover:hover)_and_(pointer:fine)]:hover:underline focus-visible:underline",
			},
		},
		compoundVariants: [
			{
				tone: "known",
				gender: "Fem",
				className: linkToneClasses.feminine,
			},
			{
				tone: "known",
				gender: "Masc",
				className: linkToneClasses.masculine,
			},
			{
				tone: "known",
				gender: "Neut",
				className: linkToneClasses.neuter,
			},
			{
				tone: "known",
				gender: "Com",
				className: linkToneClasses.common,
			},
			{
				tone: "failed",
				className:
					"no-underline [@media(hover:hover)_and_(pointer:fine)]:hover:no-underline focus-visible:no-underline",
			},
		],
		defaultVariants: { tone: "plain", interaction: "idle" },
	},
);

/**
 * Softened grammatical gender tints for words the Learner has met in another
 * text, mixed in `oklab` toward body ink so they read calmer than a locally
 * clicked `retained` word while remaining legible in light and dark themes.
 */
const familiarGenderClasses = {
	Fem: "text-[color-mix(in_oklab,var(--gender-feminine)_55%,var(--ink))]",
	Masc: "text-[color-mix(in_oklab,var(--gender-masculine)_55%,var(--ink))]",
	Neut: "text-[color-mix(in_oklab,var(--gender-neuter)_55%,var(--ink))]",
	Com: "text-[color-mix(in_oklab,var(--gender-common)_55%,var(--ink))]",
} as const;

const familiarPlainClass =
	"underline decoration-line-strong/35 decoration-dotted underline-offset-[0.22em]";

export type ReaderSegmentTone = NonNullable<
	VariantProps<typeof readerSegmentVariants>["tone"]
>;
export type ReaderSegmentInteraction = NonNullable<
	VariantProps<typeof readerSegmentVariants>["interaction"]
>;

/**
 * One selectable word inside continuous reading text. It inherits the
 * passage typography and only adds a colour for its knowledge state, a quiet
 * cue when familiar from another text, and an underline for its interaction
 * state.
 */
interface ReaderSegmentProps
	extends React.ComponentProps<"button">,
		VariantProps<typeof readerSegmentVariants> {
	readonly familiar?: boolean;
	/** Applies the unified delayed resolving opacity breath while keeping the segment's current tone. */
	readonly pending?: boolean;
}

export function ReaderSegment({
	className,
	tone,
	interaction,
	gender,
	familiar,
	pending,
	type = "button",
	...props
}: ReaderSegmentProps) {
	const resolvedTone = tone ?? "plain";
	const isFamiliar = Boolean(familiar);
	const isBreathing =
		resolvedTone !== "failed" &&
		(resolvedTone === "resolving" || Boolean(pending));
	const familiarClass =
		isFamiliar && resolvedTone === "plain"
			? gender
				? familiarGenderClasses[gender]
				: familiarPlainClass
			: undefined;

	return (
		<button
			data-slot="reader-segment"
			data-gender={
				resolvedTone === "known" || isFamiliar ? gender : undefined
			}
			data-familiar={isFamiliar ? "true" : undefined}
			type={type}
			className={cn(
				readerSegmentVariants({ tone, interaction, gender }),
				familiarClass,
				isBreathing && "word-resolving motion-reduce:animate-none",
				className,
			)}
			{...props}
		/>
	);
}

/** Text between segments, kept addressable so a sentence can be scrolled to. */
export function ReaderPlainSegment({
	className,
	...props
}: React.ComponentProps<"span">) {
	return (
		<span
			data-slot="reader-plain-segment"
			className={cn(className)}
			{...props}
		/>
	);
}
