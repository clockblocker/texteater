import { useAtom } from "@effect/atom-react";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
	Switch,
	THEME_PRESETS,
	type ThemePreset,
	useTheme,
} from "lego";
import { useId } from "react";
import { readerTypographyAtom } from "@/lib/reader-typography-atoms";

export type ThemePresetMeta = {
	readonly label: string;
	readonly paper: string;
	readonly ink: string;
	readonly ring: string;
};

export const THEME_PRESET_META: {
	readonly [K in ThemePreset]: ThemePresetMeta;
} = {
	crisp: {
		label: "Crisp",
		paper: "#fcfcfb",
		ink: "#1c2026",
		ring: "rgba(20, 26, 36, 0.16)",
	},
	paper: {
		label: "Paper",
		paper: "#f7f2e7",
		ink: "#2b251d",
		ring: "rgba(64, 48, 28, 0.2)",
	},
	slate: {
		label: "Slate",
		paper: "#1e2228",
		ink: "#e6eaf0",
		ring: "rgba(255, 255, 255, 0.18)",
	},
	ink: {
		label: "Ink",
		paper: "#171615",
		ink: "#e4e0d8",
		ring: "rgba(255, 255, 255, 0.22)",
	},
};

const FONT_FAMILIES = [
	{ value: "serif", label: "Serif" },
	{ value: "sans", label: "Sans" },
] as const;

const FONT_SIZES = ["sm", "md", "lg", "xl"] as const;

const FONT_SIZE_LABELS: Readonly<Record<(typeof FONT_SIZES)[number], string>> =
	{
		sm: "Small",
		md: "Default",
		lg: "Large",
		xl: "Extra large",
	};

const LINE_HEIGHTS = [
	{ value: "compact", label: "Compact" },
	{ value: "default", label: "Default" },
	{ value: "relaxed", label: "Relaxed" },
] as const;

const MEASURES = [
	{ value: "narrow", label: "Narrow" },
	{ value: "default", label: "Default" },
	{ value: "wide", label: "Wide" },
] as const;

function ControlLabel({ children }: { readonly children: string }) {
	return (
		<span className="text-[0.6875rem] font-medium tracking-[0.04em] text-ink-muted select-none">
			{children}
		</span>
	);
}

function ThemePresetSwatches() {
	const { resolvedPreset, setPreset } = useTheme();
	return (
		<div className="flex flex-col gap-2">
			<ControlLabel>Theme</ControlLabel>
			<fieldset
				aria-label="Theme"
				className="m-0 grid grid-cols-4 gap-2 border-0 p-0"
			>
				{THEME_PRESETS.map((preset) => {
					const meta = THEME_PRESET_META[preset];
					const active = resolvedPreset === preset;
					return (
						<button
							key={preset}
							type="button"
							aria-pressed={active}
							onClick={() => setPreset(preset)}
							className="group/swatch flex cursor-pointer touch-manipulation flex-col items-center gap-1.5 rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
						>
							<span
								className={`grid size-9 place-items-center rounded-full font-serif text-[0.75rem] font-medium transition-[scale,transform] duration-150 ease-out group-active/swatch:scale-[0.96] motion-reduce:transition-none ${
									active
										? "ring-2 ring-primary ring-offset-2 ring-offset-popover"
										: ""
								}`}
								style={{
									backgroundColor: meta.paper,
									color: meta.ink,
									boxShadow: `inset 0 0 0 1px ${meta.ring}`,
								}}
								aria-hidden="true"
							>
								Aa
							</span>
							<span
								className={`text-[0.6875rem] leading-none transition-colors duration-150 ${
									active
										? "font-medium text-ink"
										: "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:group-hover/swatch:text-ink"
								}`}
							>
								{meta.label}
							</span>
						</button>
					);
				})}
			</fieldset>
		</div>
	);
}

function SegmentedControl<T extends string>({
	label,
	options,
	value,
	onChange,
	optionClassName,
}: {
	readonly label: string;
	readonly options: readonly { readonly value: T; readonly label: string }[];
	readonly value: T;
	readonly onChange: (next: T) => void;
	readonly optionClassName?: (value: T) => string;
}) {
	return (
		<div className="flex flex-col gap-1.5">
			<ControlLabel>{label}</ControlLabel>
			<fieldset
				aria-label={label}
				className="m-0 grid auto-cols-fr grid-flow-col gap-0.5 rounded-lg border-0 bg-raised/65 p-0.5 ring-1 ring-hairline"
			>
				{options.map((option) => {
					const active = option.value === value;
					return (
						<button
							key={option.value}
							type="button"
							aria-pressed={active}
							onClick={() => onChange(option.value)}
							className={`h-7 cursor-pointer touch-manipulation rounded-[6px] px-2 text-xs transition-[background-color,color,box-shadow,scale] duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.97] motion-reduce:transition-none ${
								active
									? "bg-[var(--paper-elevated)] font-medium text-ink shadow-xs ring-1 ring-hairline"
									: "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
							} ${optionClassName ? optionClassName(option.value) : ""}`}
						>
							{option.label}
						</button>
					);
				})}
			</fieldset>
		</div>
	);
}

function FontSizeStepper({
	value,
	onChange,
}: {
	readonly value: (typeof FONT_SIZES)[number];
	readonly onChange: (next: (typeof FONT_SIZES)[number]) => void;
}) {
	const index = FONT_SIZES.indexOf(value);
	const canDecrease = index > 0;
	const canIncrease = index < FONT_SIZES.length - 1;
	const stepButtonClass =
		"grid h-7 flex-1 cursor-pointer touch-manipulation place-items-center rounded-[6px] text-xs font-medium text-ink transition-[background-color,color,scale] duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.96] active:bg-[var(--paper-elevated)] disabled:pointer-events-none disabled:text-ink-faint/55 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--paper-elevated)]";

	return (
		<div className="flex flex-col gap-1.5">
			<div className="flex items-baseline justify-between gap-2">
				<ControlLabel>Text size</ControlLabel>
				<span className="text-[0.6875rem] text-ink-faint tabular-nums">
					{FONT_SIZE_LABELS[value]}
				</span>
			</div>
			<fieldset
				aria-label="Text size"
				className="m-0 flex items-center gap-0.5 rounded-lg border-0 bg-raised/65 p-0.5 ring-1 ring-hairline"
			>
				<button
					type="button"
					disabled={!canDecrease}
					aria-label="Decrease text size"
					onClick={() => {
						const prev = FONT_SIZES[index - 1];
						if (prev) onChange(prev);
					}}
					className={stepButtonClass}
				>
					<span aria-hidden="true" className="text-[0.75rem]">
						A−
					</span>
				</button>
				<div
					aria-hidden="true"
					className="flex shrink-0 items-center gap-1 px-2"
				>
					{FONT_SIZES.map((size, stepIndex) => (
						<span
							key={size}
							className={`size-1.5 rounded-full transition-colors duration-150 ${
								stepIndex <= index
									? "bg-primary"
									: "bg-ink-faint/30"
							}`}
						/>
					))}
				</div>
				<button
					type="button"
					disabled={!canIncrease}
					aria-label="Increase text size"
					onClick={() => {
						const next = FONT_SIZES[index + 1];
						if (next) onChange(next);
					}}
					className={stepButtonClass}
				>
					<span aria-hidden="true" className="text-[0.875rem]">
						A+
					</span>
				</button>
			</fieldset>
		</div>
	);
}

/**
 * Reading appearance controls: theme preset quartet, typeface, text size,
 * line spacing, line width, and hyphenation. Reusable inside both the top bar
 * `Aa` popover and `SettingsView`.
 */
export function ReaderTypographyControls() {
	const [typography, setTypography] = useAtom(readerTypographyAtom);
	const hyphenateId = useId();

	return (
		<div className="flex flex-col gap-3.5">
			<ThemePresetSwatches />

			<SegmentedControl
				label="Typeface"
				options={FONT_FAMILIES}
				value={typography.fontFamily}
				onChange={(fontFamily) =>
					setTypography({ ...typography, fontFamily })
				}
				optionClassName={(family) =>
					family === "serif" ? "font-serif" : "font-sans"
				}
			/>

			<FontSizeStepper
				value={typography.fontSize}
				onChange={(fontSize) =>
					setTypography({ ...typography, fontSize })
				}
			/>

			<SegmentedControl
				label="Line spacing"
				options={LINE_HEIGHTS}
				value={typography.lineHeight}
				onChange={(lineHeight) =>
					setTypography({ ...typography, lineHeight })
				}
			/>

			<SegmentedControl
				label="Line width"
				options={MEASURES}
				value={typography.measure}
				onChange={(measure) =>
					setTypography({ ...typography, measure })
				}
			/>

			<div className="flex items-center justify-between gap-3 pt-0.5">
				<label
					htmlFor={hyphenateId}
					className="cursor-pointer text-xs font-medium text-ink select-none"
				>
					Hyphenation
				</label>
				<Switch
					id={hyphenateId}
					size="sm"
					checked={typography.hyphenate}
					onCheckedChange={(hyphenate) =>
						setTypography({ ...typography, hyphenate })
					}
				/>
			</div>
		</div>
	);
}

/** Quiet `Aa` top-bar trigger and popover for live reading typography & themes. */
export function ReaderTypographyPopover({
	triggerClassName,
	pillClassName,
}: {
	readonly triggerClassName: string;
	readonly pillClassName: string;
}) {
	return (
		<Popover>
			<PopoverTrigger
				render={
					<button
						type="button"
						data-heading-chrome="typography"
						aria-label="Reading appearance"
						title="Reading appearance"
						className={triggerClassName}
					/>
				}
			>
				<span className={pillClassName}>
					<span
						aria-hidden="true"
						className="font-serif text-[0.8125rem] leading-none font-medium tracking-[-0.02em]"
					>
						Aa
					</span>
				</span>
			</PopoverTrigger>
			<PopoverContent
				align="end"
				className="w-[17.5rem] p-3.5 shadow-[var(--shadow-popover)]"
			>
				<ReaderTypographyControls />
			</PopoverContent>
		</Popover>
	);
}
