/**
 * Content body for a Subject that is gone or never existed. Enclosing views
 * render this inside `<PresentationLayout heading={<PlainTitle>...</PlainTitle>}>`
 * so Cover `←` and `×` chrome stays mounted.
 */
export function NotFoundBody({
	title = "Page not found",
	description = "This destination does not exist, was removed, or is not available yet.",
}: {
	readonly title?: string;
	readonly description?: string;
}) {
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
