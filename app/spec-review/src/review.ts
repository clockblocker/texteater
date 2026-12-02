import type { SpecIssue } from "dumcorpus";
import type * as Dumcorpus from "dumcorpus/types";
import {
	type BatchRow,
	blockedReason,
	openQuestionOf,
	readBatch,
} from "./batch";
import { changedRecordIds } from "./git-status";
import {
	citationStatuses,
	createRecordStore,
	depthChangeProblem,
	isReadable,
	type ReadableRecord,
	type StoredRecord,
} from "./record-store";
import type {
	ActionView,
	BatchRowView,
	BatchView,
	IssueView,
	RecordLanguage,
	RecordView,
	SaveRequest,
	SaveResponse,
	UnitView,
} from "./shared/contract";

/** The fields of a record file the page shows, once its shape has passed. */
interface RecordFile {
	sentence: string;
	segments: Dumcorpus.Segment[];
	coverage: Dumcorpus.Coverage;
	sources: Dumcorpus.Sources;
	noTarget: Dumcorpus.NoTarget[];
	targets: {
		memberSegmentIndices: number[];
		route: { family: string; kind: string };
		notes?: { rationale?: string };
		attestation?: unknown;
	}[];
}

function recordLanguageOf(record: ReadableRecord): RecordLanguage {
	const segmented = record.check.segmentation?.language;
	if (segmented !== undefined) return segmented;
	const slash = record.id.indexOf("/");
	if (slash <= 0)
		throw new Error(
			`Readable record id lacks a language prefix: ${record.id}`,
		);
	return record.id.slice(0, slash) as RecordLanguage;
}

function lemmaHint(attestation: unknown): string | undefined {
	const canonicalForm = (
		attestation as
			| { surface?: { lemma?: { canonicalForm?: unknown } } }
			| undefined
	)?.surface?.lemma?.canonicalForm;
	return typeof canonicalForm === "string" ? canonicalForm : undefined;
}

const issueView = ({ record: _, ...issue }: SpecIssue): IssueView => issue;

function approvePreconditionProblem(
	row: BatchRow,
	record: ReadableRecord,
): string | undefined {
	const blocked = blockedReason(row);
	if (blocked) return blocked;
	const { reviewDepth } = record.check;
	if (reviewDepth !== undefined)
		return `Already reviewed through ${reviewDepth}`;
	return undefined;
}

function takeBackPreconditionProblem(
	record: ReadableRecord,
): string | undefined {
	const { reviewDepth } = record.check;
	if (reviewDepth === undefined) return "The record is a Draft";
	if (reviewDepth !== "Segmentation")
		return `Reviewed through ${reviewDepth}; only a Segmentation approval can be taken back here`;
	return undefined;
}

function approveAction(row: BatchRow, record: ReadableRecord): ActionView {
	const problem =
		approvePreconditionProblem(row, record) ??
		depthChangeProblem(record, "Segmentation");
	return problem ? { allowed: false, reason: problem } : { allowed: true };
}

function takeBackAction(record: ReadableRecord): ActionView {
	const problem =
		takeBackPreconditionProblem(record) ??
		depthChangeProblem(record, undefined);
	return problem ? { allowed: false, reason: problem } : { allowed: true };
}

/**
 * The review of one batch: its rows with their records' state, each record's
 * Segmentation, and approving a row to Segmentation depth or taking that
 * back. Reads the batch file on every call, so a ruled question unblocks
 * its rows without a restart.
 */
export function createReview(options: {
	batchPath: string;
	recordsDirectory: string;
}) {
	const store = createRecordStore(options.recordsDirectory);

	function rowView(
		row: BatchRow,
		record: StoredRecord,
		changed: ReadonlySet<string> | null,
	): BatchRowView {
		const openQuestion = openQuestionOf(row);
		const blocked = blockedReason(row);
		const sentence = (record.json as { sentence?: unknown } | undefined)
			?.sentence;
		return {
			row: row.row,
			record: row.record,
			bucket: row.bucket,
			split: row.split,
			change: row.change,
			consistencySets: row.consistencySets,
			...(openQuestion ? { openQuestion } : {}),
			...(typeof sentence === "string" ? { sentence } : {}),
			...(record.check?.reviewDepth
				? { reviewDepth: record.check.reviewDepth }
				: {}),
			...(record.check?.validThrough
				? { validThrough: record.check.validThrough }
				: {}),
			dirty: changed === null ? null : changed.has(row.record),
			...(blocked ? { blocked } : {}),
			...(record.problem ? { problem: record.problem } : {}),
		};
	}

	function recordView(
		row: BatchRow,
		record: StoredRecord,
		changed: ReadonlySet<string> | null,
	): RecordView {
		const head = {
			id: record.id,
			row: rowView(row, record, changed),
			dirty: changed === null ? null : changed.has(record.id),
		};
		if (!isReadable(record))
			return {
				...head,
				status: "unreadable",
				...(record.sha256 ? { sha256: record.sha256 } : {}),
				problem: record.problem ?? "",
				recordIssues: (record.check?.errors ?? []).map(issueView),
			};
		const file = record.json as RecordFile;
		const issues = [...record.check.errors, ...record.check.issues];
		const units: UnitView[] = file.targets.map((target) => {
			const hint = lemmaHint(target.attestation);
			return {
				memberSegmentIndices: target.memberSegmentIndices,
				route: target.route,
				...(target.notes?.rationale
					? { rationale: target.notes.rationale }
					: {}),
				...(hint ? { lemmaHint: hint } : {}),
			};
		});
		const { reviewDepth, validThrough } = record.check;
		const language = recordLanguageOf(record);
		return {
			...head,
			status: "readable",
			language,
			sha256: record.sha256,
			sentence: file.sentence,
			segments: file.segments,
			coverage: file.coverage,
			...(reviewDepth ? { reviewDepth } : {}),
			...(validThrough ? { validThrough } : {}),
			units,
			noTarget: file.noTarget,
			recordIssues: issues
				.filter((issue) => issue.layer === undefined)
				.map(issueView),
			segmentationIssues: issues
				.filter((issue) => issue.layer === "Segmentation")
				.map(issueView),
			deeperIssues: issues
				.filter(
					(issue) =>
						issue.layer !== undefined &&
						issue.layer !== "Segmentation",
				)
				.map(issueView),
			rules: citationStatuses(file.sources.rules),
			approve: approveAction(row, record),
			takeBack: takeBackAction(record),
		};
	}

	async function findRow(id: string): Promise<BatchRow | undefined> {
		const batch = await readBatch(options.batchPath);
		return batch.rows.find((row) => row.record === id);
	}

	async function view(row: BatchRow): Promise<RecordView> {
		const [record, changed] = await Promise.all([
			store.read(row.record),
			changedRecordIds(options.recordsDirectory),
		]);
		return recordView(row, record, changed);
	}

	async function save(
		request: SaveRequest,
		action: "approve" | "takeBack",
	): Promise<{ status: number; body: SaveResponse }> {
		const row = await findRow(request.id);
		if (!row)
			return {
				status: 404,
				body: {
					outcome: "refused",
					error: `${request.id} is not in the batch`,
				},
			};
		const result = await store.setReviewDepth(
			row.record,
			request.sha256,
			action === "approve" ? "Segmentation" : undefined,
			(current) =>
				action === "approve"
					? approvePreconditionProblem(row, current)
					: takeBackPreconditionProblem(current),
		);
		if (result.outcome === "refused")
			return {
				status: 422,
				body: { outcome: "refused", error: result.reason },
			};
		const changed = await changedRecordIds(options.recordsDirectory);
		const body = { record: recordView(row, result.record, changed) };
		return result.outcome === "conflict"
			? {
					status: 409,
					body: {
						outcome: "conflict",
						error: "The file changed since it was loaded",
						...body,
					},
				}
			: { status: 200, body: { outcome: "saved", ...body } };
	}

	return {
		async batch(): Promise<BatchView> {
			const batch = await readBatch(options.batchPath);
			const [records, changed] = await Promise.all([
				Promise.all(batch.rows.map((row) => store.read(row.record))),
				changedRecordIds(options.recordsDirectory),
			]);
			return {
				path: options.batchPath,
				...(batch.note ? { note: batch.note } : {}),
				rows: batch.rows.map((row, index) =>
					rowView(row, records[index] ?? { id: row.record }, changed),
				),
			};
		},
		/** The record of a batch row; undefined when no row names it. */
		async record(id: string): Promise<RecordView | undefined> {
			const row = await findRow(id);
			return row ? await view(row) : undefined;
		},
		/** Sets the record's Review Depth to Segmentation. */
		approve: (request: SaveRequest) => save(request, "approve"),
		/** Makes a record reviewed through Segmentation exactly a Draft again. */
		takeBack: (request: SaveRequest) => save(request, "takeBack"),
	};
}
