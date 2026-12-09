import { useAtomValue } from "@effect/atom-react";
import { NoteLinesSkeleton } from "lego";
import {
	readerColumnStyle,
	readerProseClass,
	readerTypographyAtom,
} from "@/lib/reader-typography-atoms";

export const READER_BODY_CLASS =
	"mx-auto w-full pt-8 pb-[max(5rem,calc(100svh-12rem))] sm:pt-12";

/** The reading column before its sentences arrive: two passages of bones set on the passage leading. */
export function ScrollViewSkeleton() {
	const typography = useAtomValue(readerTypographyAtom);
	return (
		<div
			className="w-full min-h-full flex-auto bg-paper"
			role="status"
			aria-busy="true"
			aria-label="Loading Text"
		>
			<div
				aria-hidden="true"
				className={`${READER_BODY_CLASS} space-y-7 @max-md:space-y-6 ${readerProseClass(typography)}`}
				style={readerColumnStyle(typography.measure)}
			>
				<NoteLinesSkeleton
					className="leading-[inherit]"
					widths={["w-full", "w-11/12", "w-full", "w-3/5"]}
				/>
				<NoteLinesSkeleton
					className="leading-[inherit]"
					widths={["w-full", "w-4/5", "w-2/5"]}
				/>
			</div>
		</div>
	);
}
