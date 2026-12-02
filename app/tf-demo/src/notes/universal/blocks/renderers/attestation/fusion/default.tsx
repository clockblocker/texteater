import { NoteSection } from "lego";

import { dirOf } from "../../../../../../../shared/text-direction";
import type { GrammaticalDefaultRenderer } from "../../../renderer";

/**
 * The Fusion Block: every fused word this Attestation holds a piece of, or
 * whose hidden component it owns (ADR 0035), broken down into the words it
 * stands for (`im = in + dem`). The components this Attestation realizes are
 * marked; the others belong to a neighbouring Attestation.
 */
export const renderDefaultAttestationFusion = (({ noteData }) => {
	const { fusions, surface } = noteData.presented;
	if (fusions.length === 0) return null;
	const { language } = surface;
	return (
		<NoteSection label="Fusion">
			<ul className="grid gap-3">
				{fusions.map((fusion) => (
					<li key={JSON.stringify(fusion.components)}>
						<p
							data-fusion-breakdown=""
							lang={language}
							dir={dirOf(language)}
							className="text-ink"
						>
							<bdi className="font-medium">{fusion.spelling}</bdi>
							{" = "}
							{fusion.components.map((component, position) => (
								<span key={`${position}:${component.span}`}>
									{position > 0 ? " + " : null}
									<bdi
										data-realized={
											fusion.realized.includes(
												position,
											) || undefined
										}
										className={
											fusion.realized.includes(position)
												? "font-medium underline decoration-dotted underline-offset-4"
												: "text-ink-muted"
										}
									>
										{component.surface}
									</bdi>
								</span>
							))}
						</p>
						{fusion.oneLiner ? (
							<p className="mt-1 text-sm text-ink-muted">
								{fusion.oneLiner}
							</p>
						) : null}
					</li>
				))}
			</ul>
		</NoteSection>
	);
}) satisfies GrammaticalDefaultRenderer<"Attestation">;
