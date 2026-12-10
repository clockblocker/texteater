import { convexQuery } from "@convex-dev/react-query";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import {
	NoteFrame,
	NoteLinesSkeleton,
	NoteSection,
	NoteTitle,
	NoteTitleRow,
} from "lego";
import { type ReactNode, useMemo, useState } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { HeadingSkeleton, PlainTitle } from "@/presentation/heading";
import {
	PresentationLayout,
	usePresentationHost,
} from "@/presentation/presentation-content";
import { NotFoundBody } from "@/views/not-found-view";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import type { LensTarget } from "../../../shared/navigation";
import {
	type FormationMember,
	FormationRowCard,
	type HeadRoleFilter,
	HubFilterControls,
	HubFormationsBody,
	MorphemeHubHeader,
	RootHubHeader,
	type RootTreeData,
	type SeparabilityFilter,
} from "./hub-spoke-lens-sections";

export type HubSpokeLensData = FunctionReturnType<
	typeof api.lenses.getHubSpokeLens
>;
type HubSpokeLensTarget = Extract<LensTarget, { readonly lensKind: "hub" }>;

const SEPARABILITY_LABELS: Readonly<Record<string, string>> = {
	Sep: "Separable",
	Insep: "Inseparable",
	Dual: "Separable & Inseparable",
};

const KIND_SUBTITLE_LABELS: Readonly<Record<string, string>> = {
	Prefix: "Prefix",
	Suffix: "Suffix",
	Suffixoid: "Suffixoid",
	Interfix: "Linking element",
	Ending: "Inflectional ending",
	Postfix: "Postfix",
	Transfix: "Pattern",
	Root: "Root",
	NOUN: "Noun",
	VERB: "Verb",
	ADJ: "Adjective",
	ADV: "Adverb",
};

function hubSpokeLensHeading(lens: HubSpokeLensData) {
	const subtitleParts = [
		KIND_SUBTITLE_LABELS[lens.kind] ?? lens.kind,
		lens.morphemeHeader?.separability
			? (SEPARABILITY_LABELS[lens.morphemeHeader.separability] ??
				lens.morphemeHeader.separability)
			: null,
	].filter((item): item is string => Boolean(item));

	return (
		<header>
			<NoteTitleRow>
				<NoteTitle lang={lens.language}>
					<bdi>{lens.canonicalForm}</bdi>
				</NoteTitle>
			</NoteTitleRow>
			{subtitleParts.length > 0 ? (
				<div
					data-slot="hub-subheader"
					className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-ink-muted"
				>
					{subtitleParts.map((item, idx) => (
						<span key={item} className="inline-flex items-center">
							{idx > 0 ? (
								<span
									aria-hidden="true"
									className="me-2 text-ink-faint"
								>
									·
								</span>
							) : null}
							<span>{item}</span>
						</span>
					))}
				</div>
			) : null}
		</header>
	);
}

/** Pure presentational Grouped Hub-Spoke / Morpheme / Root Hub Lens, exported for DOM tests. */
export function HubSpokeLensContent({
	lens,
	presentation = "Sheet",
	onOpenTarget,
	onExplainRoot,
	explainingRoot = false,
	explainRootError = null,
}: {
	readonly lens: HubSpokeLensData;
	readonly presentation?: "Card" | "Sheet";
	readonly onOpenTarget: (target: WorkspaceTarget) => void;
	readonly onExplainRoot?: () => void;
	readonly explainingRoot?: boolean;
	readonly explainRootError?: string | null;
}) {
	const hosted = usePresentationHost() !== null;
	const [roleFilter, setRoleFilter] = useState<HeadRoleFilter>("all");
	const [sepFilter, setSepFilter] = useState<SeparabilityFilter>("all");

	const showFormations = lens.morphemeHeader?.showFormations !== false;
	const hasRoleSplit = lens.asHeadCount > 0 || lens.asModifierCount > 0;

	const isDualPrefix = useMemo(() => {
		if (lens.morphemeHeader?.separability === "Dual") return true;
		let hasSep = false;
		let hasInsep = false;
		for (const group of lens.formations) {
			for (const member of group.formations) {
				if (member.separabilityGroup === "separable") hasSep = true;
				if (member.separabilityGroup === "inseparable") hasInsep = true;
			}
		}
		return hasSep && hasInsep;
	}, [lens.formations, lens.morphemeHeader?.separability]);

	const isRightmostCompoundHub =
		lens.family === "Lexeme" &&
		lens.defaultHeadedness === "rightmost" &&
		lens.formations.some((g) => g.group === "Compounds");

	const roleLabels = isRightmostCompoundHub
		? {
				head: `…${lens.canonicalForm}`,
				modifier: `${lens.canonicalForm}…`,
			}
		: lens.defaultHeadedness === "leftmost"
			? { head: "Main part", modifier: "Modifier" }
			: { head: "As head", modifier: "As modifier" };

	const visibleGroups = useMemo(() => {
		return lens.formations
			.map((group) => ({
				...group,
				formations: group.formations.filter((member) => {
					if (roleFilter !== "all" && member.headRole !== roleFilter)
						return false;
					if (
						sepFilter !== "all" &&
						member.separabilityGroup !== sepFilter
					)
						return false;
					return true;
				}),
			}))
			.filter((group) => group.formations.length > 0);
	}, [lens.formations, roleFilter, sepFilter]);

	const rootTree = useMemo<RootTreeData | null>(() => {
		if (!lens.rootHeader) return null;
		const hop1: FormationMember[] = [];
		const deeper: FormationMember[] = [];
		for (const group of visibleGroups) {
			for (const member of group.formations) {
				if ((member.hopDepth ?? 1) >= 2) deeper.push(member);
				else hop1.push(member);
			}
		}
		const childrenByVia = new Map<string, FormationMember[]>();
		const orphanDeeper: FormationMember[] = [];
		const parentForms = new Set<string>([
			...lens.rootHeader.baseLexemes.map((b) => b.canonicalForm),
			...hop1.map((m) => m.canonicalForm),
		]);
		for (const child of deeper) {
			if (
				child.viaCanonicalForm &&
				parentForms.has(child.viaCanonicalForm)
			) {
				const bucket = childrenByVia.get(child.viaCanonicalForm) ?? [];
				bucket.push(child);
				childrenByVia.set(child.viaCanonicalForm, bucket);
			} else {
				orphanDeeper.push(child);
			}
		}
		return { hop1, childrenByVia, orphanDeeper };
	}, [lens.rootHeader, visibleGroups]);

	return (
		<NoteFrame
			form={presentation === "Card" ? "card" : "sheet"}
			underHeading={hosted}
			frameAs={hosted ? "div" : "article"}
			data-slot="hub-spoke-lens-sheet"
			frameLabel={
				hosted ? undefined : `${lens.canonicalForm} Family Lens`
			}
		>
			{hosted ? null : hubSpokeLensHeading(lens)}

			{lens.morphemeHeader ? (
				<MorphemeHubHeader
					morpheme={lens.morphemeHeader}
					onOpenTarget={onOpenTarget}
				/>
			) : null}

			{lens.rootHeader ? (
				<RootHubHeader
					rootHeader={lens.rootHeader}
					onExplainRoot={onExplainRoot}
					explainingRoot={explainingRoot}
					explainRootError={explainRootError}
				/>
			) : null}

			{lens.rootHeader && lens.rootHeader.baseLexemes.length > 0 ? (
				<NoteSection
					label={
						lens.rootHeader.baseLexemes.length === 1
							? "Base word"
							: "Base words"
					}
				>
					<ul
						data-slot="root-base-lexemes"
						className="flex flex-col gap-1.5"
					>
						{lens.rootHeader.baseLexemes.map((base) => (
							<FormationRowCard
								key={base.readingId}
								member={{
									readingId: base.readingId,
									canonicalForm: base.canonicalForm,
									emojiDescription: base.emojiDescription,
									reflexive: null,
									kind: base.kind,
									...(base.gender
										? { gender: base.gender }
										: {}),
									...(base.gloss
										? { gloss: base.gloss }
										: {}),
									...(base.encounterCount !== undefined
										? {
												encounterCount:
													base.encounterCount,
											}
										: {}),
									target: base.target,
								}}
								roleLabels={roleLabels}
								onOpenTarget={onOpenTarget}
								nestedChildren={
									rootTree?.childrenByVia.get(
										base.canonicalForm,
									) ?? []
								}
							/>
						))}
					</ul>
				</NoteSection>
			) : null}

			{showFormations ? (
				<>
					<HubFilterControls
						lens={lens}
						roleLabels={roleLabels}
						isDualPrefix={isDualPrefix}
						hasRoleSplit={hasRoleSplit}
						roleFilter={roleFilter}
						sepFilter={sepFilter}
						onRoleFilter={setRoleFilter}
						onSepFilter={setSepFilter}
					/>
					<HubFormationsBody
						lens={lens}
						rootTree={rootTree}
						visibleGroups={visibleGroups}
						roleLabels={roleLabels}
						onOpenTarget={onOpenTarget}
					/>
				</>
			) : null}
		</NoteFrame>
	);
}

/** Connected Grouped Hub-Spoke / Morpheme / Root Hub Lens Sheet. */
export function HubSpokeLensView({
	target,
	presentation = "Sheet",
}: {
	readonly target: HubSpokeLensTarget;
	readonly presentation?: "Card" | "Sheet";
}) {
	const visitorId = useAnonymousVisitorId();
	const hosted = usePresentationHost() !== null;
	const { follow } = useWorkspaceInteraction();
	const queryClient = useQueryClient();
	const resolveShadow = useAction(
		api.shadowPromotionActions.resolveShadowOnDemand,
	);
	const [explainingRoot, setExplainingRoot] = useState(false);
	const [explainRootError, setExplainRootError] = useState<string | null>(
		null,
	);

	const queryArgs = {
		language: target.language,
		canonicalForm: target.canonicalForm,
		...(target.family ? { family: target.family } : {}),
		...(target.formKind ? { kind: target.formKind } : {}),
		...(target.shadowId
			? { shadowId: target.shadowId as Id<"shadows"> }
			: {}),
		visitorId,
	};
	const lensQuery = useQuery(
		convexQuery(api.lenses.getHubSpokeLens, queryArgs),
	);

	async function handleExplainRoot() {
		if (explainingRoot || !lensQuery.data?.rootHeader) return;
		setExplainingRoot(true);
		setExplainRootError(null);
		try {
			const rootShadowId =
				lensQuery.data.rootHeader.rootShadowId ??
				(target.shadowId as Id<"shadows"> | undefined);
			const result = await resolveShadow({
				...(rootShadowId
					? { shadowId: rootShadowId }
					: {
							rootDescriptor: {
								language: target.language,
								canonicalForm: target.canonicalForm,
							},
						}),
				visitorId,
			});
			if (result.status === "Resolved" || result.status === "Redirect") {
				await queryClient.invalidateQueries({
					queryKey: convexQuery(api.lenses.getHubSpokeLens, queryArgs)
						.queryKey,
				});
			} else {
				setExplainRootError(result.message);
			}
		} catch (cause) {
			setExplainRootError(visitorErrorMessage(cause));
		} finally {
			setExplainingRoot(false);
		}
	}

	let heading: ReactNode = null;
	let body: ReactNode;

	if (lensQuery.isPending) {
		heading = hosted ? (
			<NoteTitleRow>
				<HeadingSkeleton />
			</NoteTitleRow>
		) : null;
		body = (
			<NoteFrame
				form={presentation === "Card" ? "card" : "sheet"}
				underHeading={hosted}
			>
				<NoteSection label="Family lens" aria-busy="true">
					<NoteLinesSkeleton
						className="max-w-[38rem]"
						widths={["w-1/2", "w-full", "w-5/6"]}
					/>
				</NoteSection>
			</NoteFrame>
		);
	} else if (!lensQuery.data) {
		heading = hosted ? (
			<PlainTitle>{`${target.canonicalForm} family`}</PlainTitle>
		) : null;
		body = (
			<NotFoundBody
				title="Family lens unavailable"
				description="No word family information is available for this entry yet."
			/>
		);
	} else {
		heading = hosted ? hubSpokeLensHeading(lensQuery.data) : null;
		body = (
			<HubSpokeLensContent
				lens={lensQuery.data}
				presentation={presentation}
				onOpenTarget={follow}
				onExplainRoot={
					lensQuery.data.rootHeader
						? () => void handleExplainRoot()
						: undefined
				}
				explainingRoot={explainingRoot}
				explainRootError={explainRootError}
			/>
		);
	}

	return <PresentationLayout heading={heading}>{body}</PresentationLayout>;
}
