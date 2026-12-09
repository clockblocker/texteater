import { useNotePart } from "@/workspace/note-part";

/**
 * A Note whose Subject is gone or never was. Its Sheet's Back leaves it, so
 * it offers no way out of its own. Drawn as a Heading, it is its title.
 */
export function NotFoundView({
	title = "Page not found",
	description = "This destination does not exist, was removed, or is not available yet.",
}: {
	title?: string;
	description?: string;
}) {
	if (useNotePart() === "heading") {
		return <span className="min-w-0 truncate">{title}</span>;
	}
	return (
		<div className="flex min-h-full flex-1 items-center justify-center bg-paper px-6 py-14 text-ink">
			<div className="flex w-full max-w-sm flex-col gap-2 border-t border-hairline pt-6">
				<h1 className="text-lg leading-snug font-semibold tracking-[-0.015em] text-ink text-balance">
					{title}
				</h1>
				<p className="text-sm leading-relaxed text-ink-muted text-pretty">
					{description}
				</p>
			</div>
		</div>
	);
}
