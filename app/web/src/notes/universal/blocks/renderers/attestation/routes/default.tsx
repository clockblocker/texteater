import { LinkButton, NoteList, NoteSection } from "lego";

import { formatLemmaClassLine } from "../../../../caption/metadata";
import { citationText } from "../../../citation";
import type { GrammaticalDefaultRenderer } from "../../../renderer";
import { ConceptChipRow } from "../../common/concept-chips";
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
	const inflection = featureSummary(surface.inflectionalFeatures);
	const spelling =
		surface.spelling.kind === "Canonical"
			? null
			: `Variant: ${surface.spelling.variantTags.join(", ")}`;
	return (
		<NoteSection label="Route">
			<NoteList>
				<li>
					<LinkButton
						onClick={() =>
							PresentationCapabilities.follow(
								noteData.surfaceTarget,
							)
						}
					>
						<RouteMark hop="leadsTo" />
						<bdi>{surface.normalizedSurface}</bdi>
					</LinkButton>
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
					<LinkButton
						onClick={() =>
							PresentationCapabilities.follow(
								noteData.reading.target,
							)
						}
					>
						<RouteMark hop="leadsTo" />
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
					<RouteAside>
						{formatLemmaClassLine(
							surface.lemma.family,
							surface.lemma.kind,
						)}
					</RouteAside>
				</li>
				{noteData.expletiveDrillDown ? (
					<li data-slot="expletive-drill-down">
						<LinkButton
							onClick={() => {
								if (noteData.expletiveDrillDown) {
									PresentationCapabilities.follow(
										noteData.expletiveDrillDown.target,
									);
								}
							}}
						>
							<bdi>
								{noteData.presented.expletiveEvidence
									?.attested ??
									noteData.expletiveDrillDown.canonicalForm}
							</bdi>
							<RouteMark hop="leadsTo" className="mx-1.5" />
							<span
								aria-hidden="true"
								className="me-[0.35em] text-ink"
							>
								{noteData.expletiveDrillDown.emojiDescription}
							</span>
							<bdi>
								{noteData.expletiveDrillDown.canonicalForm}
							</bdi>
						</LinkButton>
					</li>
				) : null}
				{(noteData.auxiliaryDrillDowns ?? []).map((aux) => (
					<li
						key={`${aux.canonicalForm}:${aux.emojiDescription}`}
						data-slot="auxiliary-drill-down"
					>
						<LinkButton
							onClick={() =>
								PresentationCapabilities.follow(aux.target)
							}
						>
							<RouteMark hop="leadsTo" />
							<span
								aria-hidden="true"
								className="me-[0.35em] text-ink"
							>
								{aux.emojiDescription}
							</span>
							<bdi>{aux.canonicalForm}</bdi>
						</LinkButton>
					</li>
				))}
			</NoteList>
			{noteData.concepts && noteData.concepts.length > 0 ? (
				<ConceptChipRow
					concepts={noteData.concepts}
					follow={PresentationCapabilities.follow}
					dataSlot="attestation-concept-chips"
					className="mt-2.5"
				/>
			) : null}
		</NoteSection>
	);
}) satisfies GrammaticalDefaultRenderer<"Attestation">;
