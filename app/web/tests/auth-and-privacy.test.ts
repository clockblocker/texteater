import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { api, internal } from "../convex/_generated/api";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../shared/knowledge-preferences";
import { hasAuthCallbackParams } from "../src/lib/auth-client";
import { createTestConvex } from "./support/convex";

const savedAllowAnonymous = process.env.TF_ALLOW_ANONYMOUS;

beforeEach(() => {
	delete process.env.TF_ALLOW_ANONYMOUS;
});

afterEach(() => {
	if (savedAllowAnonymous === undefined) {
		delete process.env.TF_ALLOW_ANONYMOUS;
	} else {
		process.env.TF_ALLOW_ANONYMOUS = savedAllowAnonymous;
	}
});

const aliceIdentity = {
	tokenIdentifier: "https://auth.example.com|better-auth-alice",
	issuer: "https://auth.example.com",
	subject: "better-auth-alice",
	email: "Alice@Example.com",
	emailVerified: true,
	name: "Alice",
};

const bobIdentity = {
	tokenIdentifier: "https://auth.example.com|better-auth-bob",
	issuer: "https://auth.example.com",
	subject: "better-auth-bob",
	email: "bob@example.com",
	emailVerified: true,
	name: "Bob",
};

describe("hosted authentication and per-user privacy", () => {
	test("rejects unauthenticated public calls even when a visitorId is supplied", async () => {
		const t = createTestConvex({ requireAuth: true });

		await expect(
			t.query(api.library.list, { visitorId: "spoofed-visitor" }),
		).rejects.toThrow("Sign in to continue.");
		await expect(
			t.mutation(api.textFiles.generateUploadUrl, {
				visitorId: "spoofed-visitor",
			}),
		).rejects.toThrow("Sign in to continue.");
		await expect(
			t.mutation(api.starterShelf.ensureStarterShelf, {}),
		).rejects.toThrow("Sign in to continue.");
		await expect(
			t.action(api.dataReset.clearVisitorData, {
				visitorId: "spoofed-visitor",
			}),
		).rejects.toThrow("Sign in to continue.");
		await expect(t.query(api.users.current, {})).resolves.toBeNull();
	});

	test("derives canonical userId from JWT and ignores spoofed visitorId args", async () => {
		const t = createTestConvex({ requireAuth: true });
		const asAlice = t.withIdentity(aliceIdentity);
		const asBob = t.withIdentity(bobIdentity);

		const alice = await asAlice.mutation(api.users.ensureCurrentUser, {});
		const bob = await asBob.mutation(api.users.ensureCurrentUser, {});
		expect(alice.userId).not.toBe(bob.userId);
		expect(alice.email).toBe("alice@example.com");

		// Alice passes Bob's userId as a spoofed visitorId: server must still write under Alice.
		const toggledRu = !DEFAULT_KNOWLEDGE_SETTINGS.translations.ru;
		await asAlice.mutation(api.knowledgeSettings.update, {
			visitorId: bob.userId,
			settings: {
				...DEFAULT_KNOWLEDGE_SETTINGS,
				translations: {
					...DEFAULT_KNOWLEDGE_SETTINGS.translations,
					ru: toggledRu,
				},
			},
		});

		const aliceSettings = await asAlice.query(
			api.knowledgeSettings.get,
			{},
		);
		const bobSettings = await asBob.query(api.knowledgeSettings.get, {
			visitorId: alice.userId,
		});
		expect(aliceSettings.translations.ru).toBe(toggledRu);
		expect(bobSettings.translations.ru).toBe(
			DEFAULT_KNOWLEDGE_SETTINGS.translations.ru,
		);

		// Bob clearing data while passing Alice's ID must not touch Alice's settings.
		await asBob.action(api.dataReset.clearVisitorData, {
			visitorId: alice.userId,
		});
		expect(
			(await asAlice.query(api.knowledgeSettings.get, {})).translations
				.ru,
		).toBe(toggledRu);
	});

	test("links a new auth provider tokenIdentifier by verified email for future WorkOS/Clerk migration", async () => {
		const t = createTestConvex({ requireAuth: true });
		const betterAuthAlice = await t
			.withIdentity(aliceIdentity)
			.mutation(api.users.ensureCurrentUser, {});

		const workosAlice = await t
			.withIdentity({
				tokenIdentifier: "https://api.workos.com|user_01WORKOSALICE",
				issuer: "https://api.workos.com",
				subject: "user_01WORKOSALICE",
				email: "alice@example.com",
				emailVerified: true,
				name: "Alice Migrated",
			})
			.mutation(api.users.ensureCurrentUser, {});

		expect(workosAlice.userId).toBe(betterAuthAlice.userId);
		expect(workosAlice.name).toBe("Alice Migrated");
	});

	test("uploaded books are private per user while Starter Shelf remains shared", async () => {
		const t = createTestConvex({ requireAuth: true });
		const asAlice = t.withIdentity(aliceIdentity);
		const asBob = t.withIdentity(bobIdentity);

		await asAlice.mutation(api.users.ensureCurrentUser, {});
		await asBob.mutation(api.users.ensureCurrentUser, {});
		await t.mutation(internal.starterShelf.seedStarterShelf, {});

		const bookBytes = new TextEncoder().encode(
			"Kapitel 1\n\nDie Banken sind heute geschlossen. Ein Hund läuft im Park.\n",
		);
		const aliceStorageId = await t.run((ctx) =>
			ctx.storage.store(new Blob([bookBytes], { type: "text/plain" })),
		);
		const aliceUpload = await asAlice.action(
			api.textFileIntake.submitTextFile,
			{
				storageId: aliceStorageId,
				fileName: "Mein Privates Buch.txt",
				language: "de",
			},
		);
		expect(aliceUpload.status).toBe("Accepted");
		if (aliceUpload.status !== "Accepted")
			throw new Error("Expected Accepted");

		const aliceLibrary = await asAlice.query(api.library.list, {});
		const bobLibrary = await asBob.query(api.library.list, {});

		// Both see shared Starter Shelf items.
		expect(aliceLibrary.some((entry) => entry.shelf)).toBe(true);
		expect(bobLibrary.some((entry) => entry.shelf)).toBe(true);

		// Only Alice sees her uploaded book.
		expect(
			aliceLibrary.some(
				(entry) =>
					entry.kind === "Section" &&
					entry.sectionId === aliceUpload.sectionId,
			),
		).toBe(true);
		expect(
			bobLibrary.some(
				(entry) =>
					entry.kind === "Section" &&
					entry.sectionId === aliceUpload.sectionId,
			),
		).toBe(false);

		// Bob cannot open Alice's section codex, title, or child scroll.
		const aliceCodex = await asAlice.query(api.library.codex, {
			sectionId: aliceUpload.sectionId,
		});
		expect(aliceCodex).not.toBeNull();
		const firstEntry = aliceCodex?.entries[0];
		if (firstEntry?.kind !== "Scroll") {
			throw new Error("Expected first chapter Scroll.");
		}

		expect(
			await asBob.query(api.library.codex, {
				sectionId: aliceUpload.sectionId,
			}),
		).toBeNull();
		expect(
			await asBob.query(api.library.title, {
				kind: "Section",
				id: aliceUpload.sectionId,
			}),
		).toBeNull();
		expect(
			await asBob.query(api.scrollViews.get, {
				scrollId: firstEntry.scrollId,
			}),
		).toBeNull();
		await expect(
			asBob.mutation(api.library.open, { scrollId: firstEntry.scrollId }),
		).rejects.toThrow("This text does not exist.");

		// Bob uploading the exact same file gets his own independent private copy.
		const bobStorageId = await t.run((ctx) =>
			ctx.storage.store(new Blob([bookBytes], { type: "text/plain" })),
		);
		const bobUpload = await asBob.action(
			api.textFileIntake.submitTextFile,
			{
				storageId: bobStorageId,
				fileName: "Mein Privates Buch.txt",
				language: "de",
			},
		);
		expect(bobUpload.status).toBe("Accepted");
		if (bobUpload.status !== "Accepted")
			throw new Error("Expected Accepted");
		expect(bobUpload.sectionId).not.toBe(aliceUpload.sectionId);
	});

	test("detects Better Auth cross-domain callback params so main.tsx preserves them", () => {
		expect(hasAuthCallbackParams("")).toBe(false);
		expect(hasAuthCallbackParams("?foo=bar")).toBe(false);
		expect(hasAuthCallbackParams("?ott=abc123")).toBe(true);
		expect(hasAuthCallbackParams("?code=xyz&state=123")).toBe(true);
		expect(hasAuthCallbackParams("?error=access_denied")).toBe(true);
	});
});
