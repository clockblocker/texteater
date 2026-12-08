import { expect, test } from "bun:test";
import { formatVerbPhrase } from "./caption";
import { uiWordings } from "./wording";

test("formatVerbPhrase uses UiWording causative/causativePassive templates and falls back for custom verb forms (#1397)", () => {
	const customUi = {
		...uiWordings.en,
		causative: "{verb} (caus.)",
		causativePassive: "{verb} (caus. pass.)",
	};
	expect(
		formatVerbPhrase(
			{ form: "past", passive: false, voice: "Cau" },
			customUi,
		),
	).toBe("past (caus.)");
	expect(
		formatVerbPhrase(
			{ form: "past", passive: true, voice: "CauPass" },
			customUi,
		),
	).toBe("past (caus. pass.)");
	expect(
		formatVerbPhrase(
			{ form: "teForm", passive: false, voice: "Cau" },
			uiWordings.en,
		),
	).toBe("causative teForm");
	expect(
		formatVerbPhrase(
			{ form: "volitional", passive: true, voice: "CauPass" },
			uiWordings.en,
		),
	).toBe("causative passive volitional");
});
