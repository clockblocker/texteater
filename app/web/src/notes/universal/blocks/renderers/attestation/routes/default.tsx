import { LinkButton, NoteList, NoteSection } from "lego";

import { formatLemmaClassLine } from "../../../../caption/metadata";
import { citationText } from "../../../citation";
import type { GrammaticalDefaultRenderer } from "../../../renderer";
import { featureSummary } from "../../common/feature-values";
import { RouteAside } from "../../common/features";
import { RouteMark } from "../../common/route-mark";

/**
 * The hops from this attested form to its Reading. The Lemma is named but
 * not linked: the projection carries no Lemma identity, only the Surface's.
 */
export const renderDefaultAttestationRoutes = (({
	noteData,
	PresentationCapabilities,
	Citation,
}) => {
	const { surface } = noteData.presented;
	const hasConcepts = Boolean(
		noteData.concepts && noteData.concepts.length > 0,
	);
	const inflection = hasConcepts
		? null
		: featureSummary(surface.inflectionalFeatures);
	const spelling =
		surface.spelling.kind === "Canonical"
			? null
			: `Variant: ${surface.spelling.variantTags.join(", ")}`;
	return (
		<NoteSection
			label="Dictionary entry"
			data-block-kind="routes"
			cardBand="utility"
		>
			<NoteList>
				<li>
					<span className="inline-flex items-baseline">
						<RouteMark hop="leadsTo" />
						<LinkButton
							onClick={() =>
								PresentationCapabilities.follow(
									noteData.surfaceTarget,
								)
							}
						>
							<bdi>{surface.normalizedSurface}</bdi>
						</LinkButton>
					</span>
					{spelling ||
					inflection ||
					surface.surfaceFeatures.historicalStatus ? (
						<RouteAside>
							{[
								spelling,
								inflection,
								surface.surfaceFeatures.historicalStatus,
							]
								.filter(Boolean)
								.join(" · ")}
						</RouteAside>
					) : null}
				</li>
				<li>
					<span className="inline-flex items-baseline">
						<RouteMark hop="leadsTo" />
						<LinkButton
							onClick={() =>
								PresentationCapabilities.follow(
									noteData.reading.target,
								)
							}
						>
							<span
								aria-hidden="true"
								className="me-[0.35em] text-ink"
							>
								{noteData.reading.emojiDescription}
							</span>
							<bdi>
								{citationText(
									Citation({
										...noteData.reading,
										lemma: surface.lemma,
									}),
								)}
							</bdi>
						</LinkButton>
					</span>
					<RouteAside>
						{formatLemmaClassLine(
							surface.lemma.family,
							surface.lemma.kind,
						)}
					</RouteAside>
				</li>
				{noteData.expletiveDrillDown ? (
					<li data-slot="expletive-drill-down">
						<span className="inline-flex items-baseline">
							<bdi className="text-ink-soft">
								{noteData.presented.expletiveEvidence
									?.attested ??
									noteData.expletiveDrillDown.canonicalForm}
							</bdi>
							<RouteMark hop="leadsTo" className="mx-1.5" />
							<LinkButton
								onClick={() => {
									if (noteData.expletiveDrillDown) {
										PresentationCapabilities.follow(
											noteData.expletiveDrillDown.target,
										);
									}
								}}
							>
								<span
									aria-hidden="true"
									className="me-[0.35em] text-ink"
								>
									{
										noteData.expletiveDrillDown
											.emojiDescription
									}
								</span>
								<bdi>
									{noteData.expletiveDrillDown.canonicalForm}
								</bdi>
							</LinkButton>
						</span>
					</li>
				) : null}
				{(noteData.auxiliaryDrillDowns ?? []).map((aux) => (
					<li
						key={`${aux.canonicalForm}:${aux.emojiDescription}`}
						data-slot="auxiliary-drill-down"
					>
						<span className="inline-flex items-baseline">
							<RouteMark hop="leadsTo" />
							<LinkButton
								onClick={() =>
									PresentationCapabilities.follow(aux.target)
								}
							>
								<span
									aria-hidden="true"
									className="me-[0.35em] text-ink"
								>
									{aux.emojiDescription}
								</span>
								<bdi>{aux.canonicalForm}</bdi>
							</LinkButton>
						</span>
					</li>
				))}
			</NoteList>
		</NoteSection>
	);
}) satisfies GrammaticalDefaultRenderer<"Attestation">;
