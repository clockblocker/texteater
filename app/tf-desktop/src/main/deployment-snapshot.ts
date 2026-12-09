import { createHash } from "node:crypto";
import { createReadStream, createWriteStream, existsSync } from "node:fs";
import {
	chmod,
	lstat,
	mkdir,
	mkdtemp,
	readdir,
	writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

interface SnapshotOptions {
	readonly userDataDir: string;
	readonly previousSha256?: string;
	readonly nextSha256: string;
	readonly maxBytes?: number;
	readonly maxDurationMs?: number;
}

/** Caller must exclusively own the data directory and stop its backend first.
 * No partial or complete snapshot is ever removed or reused automatically.
 * The complete marker is written only after every copied file is verified.
 */
export async function snapshotStoppedDeployment(
	options: SnapshotOptions,
): Promise<string | null> {
	const source = join(options.userDataDir, "convex");
	if (
		!existsSync(join(source, "convex_local_backend.sqlite3")) ||
		options.previousSha256 === options.nextSha256
	)
		return null;
	const maxBytes = options.maxBytes ?? 2 * 1024 * 1024 * 1024;
	const signal = AbortSignal.timeout(options.maxDurationMs ?? 120_000);
	const backups = join(options.userDataDir, "backups");
	await mkdir(backups, { recursive: true, mode: 0o700 });
	await chmod(backups, 0o700);
	const destination = await mkdtemp(join(backups, "pre-upgrade-"));
	await chmod(destination, 0o700);
	const files: { path: string; size: number; sha256: string }[] = [];
	let totalBytes = 0;
	let entryCount = 0;
	const checkBounds = () => {
		signal.throwIfAborted();
		if (totalBytes > maxBytes || entryCount > 100_000)
			throw new Error(
				"Snapshot exceeds safety limits (2 GiB / 100000 entries by default).",
			);
	};
	const digest = async (path: string): Promise<string> => {
		const hash = createHash("sha256");
		const stream = createReadStream(path, { signal });
		for await (const chunk of stream) hash.update(chunk);
		return hash.digest("hex");
	};
	const copy = async (relative: string): Promise<void> => {
		checkBounds();
		entryCount += 1;
		const from = join(source, relative);
		const to = join(destination, "convex", relative);
		const before = await lstat(from);
		if (before.isSymbolicLink())
			throw new Error(
				"Snapshot refuses symbolic links in the deployment directory.",
			);
		if (before.isDirectory()) {
			await mkdir(to, { mode: 0o700 });
			for (const name of await readdir(from))
				await copy(join(relative, name));
			return;
		}
		if (!before.isFile())
			throw new Error("Snapshot refuses non-regular deployment files.");
		totalBytes += before.size;
		checkBounds();
		const hash = createHash("sha256");
		let copiedBytes = 0;
		const meter = new Transform({
			transform(chunk: Buffer, _encoding, callback) {
				copiedBytes += chunk.length;
				if (copiedBytes > before.size) {
					callback(new Error("Snapshot source changed during copy."));
					return;
				}
				hash.update(chunk);
				callback(null, chunk);
			},
		});
		await pipeline(
			createReadStream(from),
			meter,
			createWriteStream(to, { flags: "wx", mode: 0o600 }),
			{ signal },
		);
		const after = await lstat(from);
		const sha256 = hash.digest("hex");
		if (
			copiedBytes !== before.size ||
			after.size !== before.size ||
			after.mtimeMs !== before.mtimeMs ||
			(await digest(to)) !== sha256
		)
			throw new Error(
				"Snapshot verification failed; source may have changed.",
			);
		files.push({ path: relative, size: copiedBytes, sha256 });
	};
	try {
		await copy("");
		checkBounds();
		await writeFile(
			join(destination, "snapshot.json"),
			`${JSON.stringify({ complete: true, createdAt: new Date().toISOString(), previousSha256: options.previousSha256 ?? null, nextSha256: options.nextSha256, totalBytes, files }, null, 2)}\n`,
			{ flag: "wx", mode: 0o600, signal },
		);
		return destination;
	} catch (error) {
		throw new Error(
			`Snapshot failed; backend was not started. Incomplete copy retained at ${destination}. ${error instanceof Error ? error.message : String(error)}`,
			{ cause: error },
		);
	}
}
