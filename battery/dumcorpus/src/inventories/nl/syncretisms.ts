import { lemmaIdentityKey } from "dumling";
import type * as Dumling from "dumling/types";
import type { AuthoredMember } from "../member.js";
import { dutchPronounSyncretisms } from "./pronouns.js";

let byIdentity: ReadonlyMap<string, AuthoredMember<"nl">> | undefined;

function syncretismsByIdentity(): ReadonlyMap<string, AuthoredMember<"nl">> {
	if (byIdentity === undefined) {
		const index = new Map<string, AuthoredMember<"nl">>();
		for (const member of dutchPronounSyncretisms) {
			const key = lemmaIdentityKey(member.lemma);
			if (!index.has(key)) index.set(key, member);
		}
		byIdentity = index;
	}
	return byIdentity;
}

/**
 * The generated member of the Dutch PRON Syncretism a Lemma names (system ADR
 * 0046, nl/ADR-0005), or undefined when it names none.
 */
export function dutchSyncretismFor(
	lemma: Dumling.Lemma,
): AuthoredMember<"nl"> | undefined {
	if (
		!("syncretic" in lemma) ||
		lemma.syncretic === undefined ||
		lemma.language !== "nl"
	)
		return undefined;
	return syncretismsByIdentity().get(lemmaIdentityKey(lemma));
}
