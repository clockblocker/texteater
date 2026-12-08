import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "../utils";
import { linkToneClasses } from "./link-tone";

/**
 * Two independent axes describe a word in running text.
 *
 * `tone` is what the dictionary knows about it. It sets the colour and the
 * shape its underline would take: a hairline for a Unit or an unknown word,
 * a dashed rule while resolving. Idle words carry no rule at all; colour
 * alone marks them. A resolving word is not a colour but a motion: the
 * skeleton's band of light sweeping it from ink to blue. A word whose
 * resolution failed for good is dead
 * text: unknown ink, no rule, no pointer, whatever the interaction says.
 *
 * `interaction` is what the reader is doing with it. Previewed (hover or
 * focus) draws the tone's hairline rule; pressed locks the rule immediately on
 * pointer-down so split units acknowledge a tap on frame 0; selected firms it
 * into an unbroken rule plus a whisper `currentColor` ink halo
 * (`--word-selected-bg`) that keeps discontinuous split units visually united
 * against bright undimmed prose without mimicking browser selection (`--selection`).
 * `hover` lets CSS `:hover` and `:focus-visible` draw the previewed rule
 * where no React state tracks it, such as the members of a Quote.
 */
const readerSegmentVariants = cva(
	"relative cursor-pointer appearance-none rounded-[3px] border-0 bg-transparent p-0 font-[inherit] tracking-[inherit] text-[inherit] leading-[inherit] underline-offset-[0.18em] transition-[color,background-color,border-color,outline-color,text-decoration-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] before:absolute before:inset-x-0 before:-inset-y-[0.2em] active:scale-[0.975] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-link disabled:cursor-wait motion-reduce:transition-none motion-reduce:active:scale-100",
	{
		variants: {
			tone: {
				plain: "decoration-current/40 decoration-[0.06em]",
				unknown:
					"text-word-unknown decoration-current/40 decoration-[0.06em]",
				resolving:
					"word-sheen bg-ink bg-clip-text text-transparent decoration-dashed decoration-[0.09em] motion-reduce:animate-none motion-reduce:bg-none motion-reduce:text-word-resolving",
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
					"bg-[var(--word-selected-bg)] -mx-[0.14em] px-[0.14em] py-[0.03em] rounded-[4px] underline decoration-current decoration-[0.12em] underline-offset-[0.22em] [text-decoration-skip-ink:none]",
				hover: "hover:underline focus-visible:underline",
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
					"no-underline hover:no-underline focus-visible:no-underline",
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
export function ReaderSegment({
	className,
	tone,
	interaction,
	gender,
	familiar,
	type = "button",
	...props
}: React.ComponentProps<"button"> &
	VariantProps<typeof readerSegmentVariants> & {
		readonly familiar?: boolean;
	}) {
	const resolvedTone = tone ?? "plain";
	const isFamiliar = Boolean(familiar);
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
