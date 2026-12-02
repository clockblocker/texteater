import type * as Dumling from "dumling/types";

const panelLabels: Readonly<Record<string, string>> = {
	number: "Getal",
	present: "Tegenwoordige tijd",
	preterite: "Verleden tijd",
	participle: "Voltooid deelwoord",
	imperative: "Gebiedende wijs",
	comparison: "Trappen van vergelijking",
};

const degreeLabels: Readonly<Record<string, string>> = {
	Pos: "Stellende trap",
	Cmp: "Vergrotende trap",
	Sup: "Overtreffende trap",
};

function axisLabel(bundle: Dumling.FeatureBundle): string {
	if (bundle.degree !== undefined)
		return degreeLabels[bundle.degree] ?? bundle.degree;
	if (bundle.participleForm === "Past") return "Voltooid deelwoord";
	if (bundle.participleForm === "Pres") return "Onvoltooid deelwoord";
	if (bundle.person !== undefined && bundle.number !== undefined) {
		if (bundle.number === "Plur") {
			if (bundle.person === "1") return "wij";
			if (bundle.person === "2") return "jullie";
			return "zij";
		}
		if (bundle.person === "1") return "ik";
		if (bundle.person === "2") return "jij / u";
		return "hij / zij / het";
	}
	if (bundle.number === "Sing") return "Enkelvoud";
	if (bundle.number === "Plur") return "Meervoud";
	return "";
}

function bundleLabel(bundle: Dumling.FeatureBundle): string {
	const parts: string[] = [];
	if (bundle.verbForm === "Inf") parts.push("infinitief");
	if (bundle.perfect === "Yes") parts.push("voltooid");
	if (bundle.future === "Yes")
		parts.push(bundle.tense === "Past" ? "voorwaardelijk" : "toekomend");
	if (bundle.tense === "Pres") parts.push("o.t.t.");
	else if (bundle.tense === "Past") parts.push("o.v.t.");
	if (bundle.mood === "Imp") parts.push("gebiedende wijs");
	else if (bundle.mood === "Sub") parts.push("aanvoegende wijs");
	if (bundle.passive === "Process" || bundle.voice === "Pass")
		parts.push("lijdende vorm");
	else if (bundle.passive === "Recipient") parts.push("ontvanger-passief");
	if (bundle.voice === "Cau") parts.push("causatief");
	if (bundle.expletive === "Subject") parts.push("loos onderwerp het");
	const axis = axisLabel(bundle);
	if (axis !== "") parts.push(axis);
	return parts.join(" · ");
}

export const dutchLabels = {
	panel: (id: string) => panelLabels[id] ?? id,
	axis: axisLabel,
	bundle: bundleLabel,
} as const;
