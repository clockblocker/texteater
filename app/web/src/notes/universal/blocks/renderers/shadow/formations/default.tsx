import { isSupportedTargetLanguage } from "../../../../../../../shared/supported-target-language";
import type { GrammaticalDefaultRenderer } from "../../../renderer";
import { FormationsSection } from "../../common/formations";

/**
 * A pending base's Formations (ADR 0050, ADR 0059): the Shadow Note carries
 * them until the base's Lemma is stored, with a one-click jump into its
 * Hub-Spoke Family Lens.
 */
export const renderDefaultShadowFormations = (({
	noteData,
	PresentationCapabilities,
	Citation,
}) => {
	const { language, canonicalForm, family, kind } = noteData.descriptor;
	const onOpenHubLens = isSupportedTargetLanguage(language)
		? () =>
				PresentationCapabilities.follow({
					kind: "Lens",
					lensKind: "hub",
					language,
					canonicalForm,
					family,
					formKind: kind,
					shadowId: noteData.target.shadowId,
				})
		: undefined;
	return (
		<FormationsSection
			formations={noteData.formations}
			follow={PresentationCapabilities.follow}
			cite={Citation}
			onOpenHubLens={onOpenHubLens}
		/>
	);
}) satisfies GrammaticalDefaultRenderer<"Shadow">;
