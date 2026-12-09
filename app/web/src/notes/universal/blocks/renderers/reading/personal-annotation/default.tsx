import type { ReadingDefaultRenderer } from "../../../renderer";
import { PersonalAnnotationEditor } from "../../common/personal-annotation-editor";

export const renderReadingPersonalAnnotation = (({
	noteData,
	PresentationCapabilities,
}) => (
	<PersonalAnnotationEditor
		key={noteData.reading.ownerKey}
		value={noteData.personalAnnotation}
		save={PresentationCapabilities.personalAnnotation.save}
		isSaving={PresentationCapabilities.personalAnnotation.isSaving}
		error={PresentationCapabilities.personalAnnotation.error}
	/>
)) satisfies ReadingDefaultRenderer;
