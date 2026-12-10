import { isSupportedTargetLanguage } from "../../../../../../../shared/supported-target-language";
import type { GrammaticalDefaultRenderer } from "../../../renderer";
import { FormationsSection } from "../../common/formations";

/** The stored words whose Constituents link to this Lemma (ADR 0050, ADR 0059). */
export const renderDefaultLemmaFormations = (({
	noteData,
	PresentationCapabilities,
	Citation,
}) => {
	const { language, canonicalForm, family, kind } = noteData.presented;
	const onOpenHubLens = isSupportedTargetLanguage(language)
		? () =>
				PresentationCapabilities.follow({
					kind: "Lens",
					lensKind: "hub",
					language,
					canonicalForm,
					family,
					formKind: kind,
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
}) satisfies GrammaticalDefaultRenderer<"Lemma">;
