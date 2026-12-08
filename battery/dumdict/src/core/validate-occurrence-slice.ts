import { lemmaIdentityKey, readingIdentityKey, sameLemma } from "dumling";
import type * as Dumling from "dumling/types";
import { directRelationsFor, parseLemmaParadigm } from "dumrel";

import type {
	AttestationLink,
	LemmaRecord,
	ReadingEntry,
} from "../domain-types";
import type { LemmaSlice } from "../dto";
import {
	parseAsReadingEntry,
	unwrapDumdictParse,
} from "../parsing/lightweight-parsers";
import type {
	OccurrenceSlice,
	OccurrenceSliceRequest,
	RekeySurfacesSlice,
	RekeySurfacesSliceRequest,
} from "../storage";
import {
	derivePendingEntryId,
	pendingSemanticRelationLocatorKey,
	unitShadowOf,
} from "./pending";
import {
	assertNoDuplicates,
	validateLemmaRecord,
	validatePendingRecord,
	validateReading,
	validateReadingEntry,
	validateRevision,
	validateSurfaceEntry,
} from "./validate-records";

/** A Lemma's Paradigm licenses only its listed Readings, as Dumrel checks it. */
function validateParadigmReadings<L extends Dumling.Language>(
	record: LemmaRecord<L>,
	readings: readonly Dumling.Reading<L>[],
) {
	if (record.paradigm === undefined) return;
	const parsed = parseLemmaParadigm({
		lemma: record.lemma,
		paradigm: record.paradigm,
		readings,
	});
	if (!parsed.success)
		throw new Error(
			`stored Lemma Paradigm does not fit the Lemma's Readings: ${parsed.error.message}`,
		);
}

function validateLemmaReadingMembership<L extends Dumling.Language>(
	lemma: Dumling.Lemma<L>,
	readings: readonly Dumling.Reading<L>[],
	record: LemmaRecord<L> | undefined,
): Set<string> {
	const readingKeys = new Set<string>();
	for (const reading of readings) {
		if (!sameLemma(reading.lemma, lemma))
			throw new Error("Lemma Reading belongs to another Lemma.");
		const key = readingIdentityKey(reading);
		if (readingKeys.has(key))
			throw new Error("Lemma Readings contains duplicates.");
		readingKeys.add(key);
	}
	if (record) validateParadigmReadings(record, readings);
	return readingKeys;
}

/**
 * Every stored Reading of one Lemma, each once, which the Lemma's stored
 * Paradigm, when the slice holds it, licenses.
 */
export function validateLemmaReadings<L extends Dumling.Language>(
	expected: L,
	lemma: Dumling.Lemma<L>,
	readings: readonly Dumling.Reading<L>[],
	record: LemmaRecord<L> | undefined,
) {
	for (const reading of readings) {
		validateReading(expected, reading);
		if (!sameLemma(reading.lemma, lemma))
			throw new Error("Lemma Reading belongs to another Lemma.");
	}
	validateLemmaReadingMembership(lemma, readings, record);
}

/** Stored Attestation Links, each with a requested ref. */
export function validateLinksWithRefs<L extends Dumling.Language>(
	expected: L,
	links: readonly AttestationLink<L>[],
	refs: readonly string[],
) {
	const requestedRefs = new Set(refs);
	for (const link of links) {
		unwrapDumdictParse(
			parseAsReadingEntry(
				{
					reading: link.reading,
					attestedTranslations: [],
					attestationLinks: [link],
					notes: "",
				},
				expected,
			),
		);
		if (!requestedRefs.has(link.ref))
			throw new Error(
				"Attestation Link was not requested by this workflow.",
			);
	}
}

/**
 * One whole Lemma: its records parse, each belongs to it once, its Paradigm
 * licenses only its Readings, and each link names a Surface it owns or none.
 */
function validateLemmaSlice<L extends Dumling.Language>(
	expected: L,
	slice: LemmaSlice<L>,
) {
	const { lemma } = slice.lemmaRecord;
	validateLemmaRecord(expected, slice.lemmaRecord);
	for (const entry of slice.readingEntries)
		validateReadingEntry(expected, entry);
	for (const entry of slice.ownedSurfaceEntries) {
		validateSurfaceEntry(expected, entry);
		if (!sameLemma(entry.ownerLemma, lemma))
			throw new Error("Lemma Slice Surface belongs to another Lemma.");
	}
	assertNoDuplicates(
		slice.ownedSurfaceEntries.map(({ id }) => id),
		"Lemma Slice Surfaces",
	);
	const readingKeys = validateLemmaReadingMembership(
		lemma,
		slice.readingEntries.map(({ reading }) => reading),
		slice.lemmaRecord,
	);
	const surfaceIds = new Set<string>(
		slice.ownedSurfaceEntries.map(({ id }) => id),
	);
	for (const entry of slice.readingEntries)
		for (const { surfaceId } of entry.attestationLinks)
			if (!surfaceIds.has(surfaceId))
				throw new Error(
					"Attestation Link names a Surface its Lemma does not own.",
				);
	for (const record of slice.pendingRelations) {
		validatePendingRecord(expected, record);
		if (!readingKeys.has(readingIdentityKey(record.sourceReading)))
			throw new Error(
				"Lemma Slice pending relation has a source outside the Lemma.",
			);
	}
}

/**
 * Each Reading outside the slice's Lemmas once, each claiming one of them or
 * one of their Readings, and each stored Shadow relation one of them matches
 * once.
 */
function validateClaimsOnSlice<L extends Dumling.Language>(
	expected: L,
	slice: OccurrenceSlice<L>,
) {
	const lemmaKeys = new Set(
		slice.lemmas.map(({ lemmaRecord }) =>
			lemmaIdentityKey(lemmaRecord.lemma),
		),
	);
	for (const entry of slice.claimingReadings) {
		validateReadingEntry(expected, entry);
		if (lemmaKeys.has(lemmaIdentityKey(entry.reading.lemma)))
			throw new Error(
				"claiming Reading belongs to an occurrence Lemma, which holds it.",
			);
		if (!claimsOneOf(entry, lemmaKeys))
			throw new Error(
				"claiming Reading claims no occurrence Lemma or Reading.",
			);
	}
	assertNoDuplicates(
		slice.claimingReadings.map(({ reading }) =>
			readingIdentityKey(reading),
		),
		"claiming Readings",
	);
	const pendingIds = new Set<string>(
		slice.lemmas.map(({ lemmaRecord }) =>
			derivePendingEntryId<L>(unitShadowOf<L>(lemmaRecord.lemma)),
		),
	);
	for (const record of slice.pendingRelationsMatchingLemmas) {
		validatePendingRecord(expected, record);
		if (!pendingIds.has(record.locator.targetPendingId))
			throw new Error(
				"pending Semantic Relation matches no occurrence Lemma.",
			);
	}
	assertNoDuplicates(
		slice.pendingRelationsMatchingLemmas.map(({ locator }) =>
			pendingSemanticRelationLocatorKey(locator),
		),
		"pending Semantic Relations matching occurrence Lemmas",
	);
}

function claimsOneOf<L extends Dumling.Language>(
	entry: ReadingEntry<L>,
	lemmaKeys: ReadonlySet<string>,
): boolean {
	const relations = entry.knowledge?.semanticRelations;
	if (!relations) return false;
	if (relations.targetKind === "reading")
		return (relations.synonym ?? []).some((target) =>
			lemmaKeys.has(lemmaIdentityKey(target.lemma)),
		);
	return directRelationsFor(entry.reading.lemma.language).some((relation) =>
		(relations[relation] ?? []).some((target) =>
			lemmaKeys.has(lemmaIdentityKey(target)),
		),
	);
}

/**
 * Each Lemma once and whole, each holding a link with a requested ref or a
 * requested Reading, and the claims on them.
 */
export function validateOccurrenceSlice<L extends Dumling.Language>(
	expected: L,
	slice: OccurrenceSlice<L>,
	request: OccurrenceSliceRequest<L>,
) {
	validateRevision(slice.revision);
	assertNoDuplicates(
		slice.lemmas.map(({ lemmaRecord }) =>
			lemmaIdentityKey(lemmaRecord.lemma),
		),
		"occurrence Lemmas",
	);
	const requestedRefs = new Set(request.refs);
	const requestedReadingKeys = new Set(
		(request.readings ?? []).map(readingIdentityKey),
	);
	for (const lemma of slice.lemmas) {
		validateLemmaSlice(expected, lemma);
		if (
			!lemma.readingEntries.some(
				(entry) =>
					entry.attestationLinks.some(({ ref }) =>
						requestedRefs.has(ref),
					) ||
					(requestedReadingKeys.size > 0 &&
						requestedReadingKeys.has(
							readingIdentityKey(entry.reading),
						)),
			)
		)
			throw new Error(
				"occurrence Lemma was not requested by this workflow.",
			);
	}
	validateClaimsOnSlice(expected, slice);
}

function validateStringList(value: unknown, context: string) {
	if (!Array.isArray(value) || value.some((item) => typeof item !== "string"))
		throw new Error(`${context} is not a list of strings.`);
}

/**
 * Each requested Surface's id, owner and note, once, and each Reading whose
 * links name one of them.
 */
export function validateRekeySurfacesSlice<L extends Dumling.Language>(
	expected: L,
	slice: RekeySurfacesSlice<L>,
	request: RekeySurfacesSliceRequest<L>,
) {
	validateRevision(slice.revision);
	const requested = new Set<string>(request.surfaceIds);
	for (const entry of slice.surfaces) {
		if (!requested.has(entry.id))
			throw new Error(
				"stored Surface was not requested by this workflow.",
			);
		validateLemmaRecord(expected, { lemma: entry.ownerLemma });
		validateStringList(entry.attestedTranslations, "Surface translations");
		validateStringList(entry.attestations, "Surface attestations");
		if (typeof entry.notes !== "string")
			throw new Error("Surface notes are not a string.");
	}
	assertNoDuplicates(
		slice.surfaces.map(({ id }) => id),
		"re-keyed Surfaces",
	);
	for (const entry of slice.readings) {
		validateReadingEntry(expected, entry);
		if (
			!entry.attestationLinks.some(({ surfaceId }) =>
				requested.has(surfaceId),
			)
		)
			throw new Error(
				"re-keyed Reading was not requested by this workflow.",
			);
	}
	assertNoDuplicates(
		slice.readings.map(({ reading }) => readingIdentityKey(reading)),
		"re-keyed Readings",
	);
}
