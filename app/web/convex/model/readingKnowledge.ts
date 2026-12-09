import { isRecord } from "common-utils";

export type AnyRecord = Record<string, unknown>;

export function optionalRecord(value: unknown): AnyRecord | undefined {
	return isRecord(value) ? value : undefined;
}

export function requireRecord(value: unknown, context: string): AnyRecord {
	if (!isRecord(value)) throw new Error(`${context} must be an object.`);
	return value;
}

export function requireString(value: unknown, context: string): string {
	if (typeof value !== "string" || value.length === 0) {
		throw new Error(`${context} must be a non-empty string.`);
	}
	return value;
}

export function withoutKeys(
	record: AnyRecord,
	keys: readonly string[],
): AnyRecord {
	const result = { ...record };
	for (const key of keys) delete result[key];
	return result;
}
