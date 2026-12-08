/**
 * Copies a value stored under `legacyKey` into `key` once, when `key` is not
 * yet present, then removes `legacyKey`. Kept free of Effect so `main.tsx`
 * and pre-mount storage helpers stay out of the Effect bundle.
 */
export function migrateLegacyLocalStorageKey(
	legacyKey: string,
	key: string,
	storage:
		| Pick<Storage, "getItem" | "setItem" | "removeItem">
		| undefined = typeof localStorage === "undefined"
		? undefined
		: localStorage,
): void {
	if (!storage) return;
	try {
		if (storage.getItem(key) !== null) return;
		const legacyValue = storage.getItem(legacyKey);
		if (legacyValue === null) return;
		storage.setItem(key, legacyValue);
		storage.removeItem(legacyKey);
	} catch {
		// Ignore Storage access or quota failures.
	}
}
