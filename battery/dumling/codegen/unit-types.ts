import {
	compileZodValidationArtifacts,
	type ExternalOutputTypes,
	emitInlineOutputType,
	emitValidationOutputTypes,
} from "common-utils/validation-compiler";
import {
	articleEvidenceSchema,
	memberSchema,
	spellingSchema,
	surfaceFeaturesSchema,
	type UnitKindSchema,
	VariantTagSchema,
} from "../src/schemas/unit-parts.js";
import { registrations } from "./operations.js";
import type { SourceRoute } from "./routes.js";

type Artifact = ExternalOutputTypes["artifact"];
type Constraint = Artifact["roots"][string];
type ObjectConstraint = Extract<
	Constraint,
	readonly ["object", unknown, unknown]
>;
type UnitKindName = (typeof UnitKindSchema.options)[number];
type SyncretizableUnitKindName = "Lemma" | "Surface";

export type LanguageUnitMetadata = {
	readonly hasLemmaSyncretism: boolean;
	readonly hasSurfaceSyncretism: boolean;
};

const STANDARD_ATTESTATION_FIELDS = new Set([
	"unitKind",
	"surface",
	"members",
	"realizationCoverage",
	"articleEvidence",
]);

const pascalWord = (value: string): string =>
	value === value.toUpperCase()
		? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase()
		: value.charAt(0).toUpperCase() + value.slice(1);

const pascalLanguage = (language: string): string =>
	language.charAt(0).toUpperCase() + language.slice(1);

const routeTypePrefix = (route: SourceRoute): string =>
	`${pascalLanguage(route.language)}${route.family}${pascalWord(route.kind)}`;

function deref(artifact: Artifact, node: Constraint): Constraint {
	let current = node;
	for (;;) {
		if (current[0] === "ref") {
			const target = artifact.definitions[current[1]];
			if (!target) throw Error(`Missing definition ${current[1]}`);
			current = target;
			continue;
		}
		if (current[0] === "pipe") {
			current = current[1];
			continue;
		}
		return current;
	}
}

function unwrapOptional(artifact: Artifact, node: Constraint): Constraint {
	const resolved = deref(artifact, node);
	if (resolved[0] !== "optional")
		throw Error(`Expected optional constraint, found ${resolved[0]}`);
	return resolved[1];
}

function unwrapNullableOrOptionalRef(
	artifact: Artifact,
	node: Constraint,
): string | undefined {
	let current = node;
	let lastRef: string | undefined;
	for (;;) {
		if (current[0] === "ref") {
			lastRef = current[1];
			const target = artifact.definitions[current[1]];
			if (!target) throw Error(`Missing definition ${current[1]}`);
			if (
				target[0] === "optional" ||
				target[0] === "nullable" ||
				target[0] === "pipe"
			) {
				current = target;
				continue;
			}
			return lastRef;
		}
		if (
			current[0] === "optional" ||
			current[0] === "nullable" ||
			current[0] === "pipe"
		) {
			current = current[1];
			continue;
		}
		return lastRef;
	}
}

function objectConstraint(
	artifact: Artifact,
	node: Constraint,
): ObjectConstraint {
	const resolved = deref(artifact, node);
	if (resolved[0] !== "object")
		throw Error(`Expected object constraint, found ${resolved[0]}`);
	return resolved;
}

/**
 * Computes the route coordinate domains shared across every language's
 * generated grids: all Families, all Kinds, and each Family's own Kind domain.
 */
export function collectRouteDomains(routes: readonly SourceRoute[]) {
	const families = [
		...new Set(routes.map((route) => route.family)),
	].toSorted();
	const allKinds = [...new Set(routes.map((route) => route.kind))].toSorted();
	const familyKinds = new Map<string, string[]>();
	for (const family of families) {
		familyKinds.set(
			family,
			[
				...new Set(
					routes
						.filter((route) => route.family === family)
						.map((route) => route.kind),
				),
			].toSorted(),
		);
	}
	return { families, allKinds, familyKinds };
}

/**
 * Builds `src/generated/unit-parts.ts` from canonical Zod unit-part schemas
 * plus the `never`-filler interfaces that let per-language grids extend them
 * nominally without repeating absent Kind keys.
 */
export function buildUnitParts(options: {
	kinds: readonly UnitKindName[];
	families: readonly string[];
	allKinds: readonly string[];
	familyKinds: ReadonlyMap<string, readonly string[]>;
	typePreservingOperations: readonly string[];
}): {
	emitSource: (needsNoFamilyGrid: boolean) => string;
	externalParts: ExternalOutputTypes[];
	externalShapes: ReadonlySet<string>;
} {
	const { kinds, families, allKinds, familyKinds, typePreservingOperations } =
		options;
	const partSchemas = {
		VariantTag: VariantTagSchema,
		SurfaceSpelling: spellingSchema,
		SurfaceFeatures: surfaceFeaturesSchema,
		AttestationMember: memberSchema,
		ArticleEvidence: articleEvidenceSchema,
	};
	const compiled = compileZodValidationArtifacts({
		schemas: partSchemas,
		operations: registrations,
	});
	const roots: Record<string, Constraint> = { ...compiled.roots };
	const exports: Record<string, string> = {};
	const unexported: string[] = [];

	// Extract shared Fusion sub-shapes from AttestationMember's Fused branch so
	// AttestationMember and ArticleEvidence reuse them instead of copying them.
	const memberUnion = deref(compiled, compiled.roots.AttestationMember);
	if (memberUnion[0] === "union") {
		for (const branch of memberUnion[1]) {
			const shape = objectConstraint(compiled, branch)[1];
			if (shape.fusion?.[0] === "ref") {
				const fusionNode = deref(compiled, shape.fusion);
				if (fusionNode[0] === "object") {
					const componentsNode = fusionNode[1].components;
					if (componentsNode) {
						const tuple = deref(compiled, componentsNode);
						if (
							tuple[0] === "tuple" &&
							tuple[1][0]?.[0] === "ref"
						) {
							roots.__FusionComponent = tuple[1][0];
							exports.FusionComponent = "__FusionComponent";
							unexported.push("FusionComponent");
						}
					}
				}
				roots.__AttestationFusion = shape.fusion;
				exports.AttestationFusion = "__AttestationFusion";
				unexported.push("AttestationFusion");
				break;
			}
		}
	}

	for (const name of [
		"VariantTag",
		"SurfaceSpelling",
		"SurfaceFeatures",
		"AttestationMember",
		"ArticleEvidence",
	] as const) {
		exports[name] = name;
	}

	const emittedParts = emitValidationOutputTypes({
		artifact: { definitions: compiled.definitions, roots },
		exports,
		unexported,
		typePreservingOperations,
	});

	const noKindBody = allKinds.map((kind) => `${kind}: never;`).join(" ");
	const nonFamilyInterfaces = families.flatMap((family) => {
		const present = new Set(familyKinds.get(family) ?? []);
		const missing = allKinds.filter((kind) => !present.has(kind));
		if (missing.length === 0) return [];
		return [
			`export interface Non${family}Kinds { ${missing.map((kind) => `${kind}: never;`).join(" ")} }`,
		];
	});
	const emitSource = (needsNoFamilyGrid: boolean): string => {
		const noFamilyGrid = needsNoFamilyGrid
			? `export interface NoFamilyGrid { ${families.map((family) => `${family}: NoKind;`).join(" ")} }`
			: "";
		return [
			"// Generated from canonical Zod unit schemas. Run bun run generate.",
			`export type UnitKind = ${kinds.map((value) => JSON.stringify(value)).join(" | ")};`,
			emittedParts,
			`export interface NoKind { ${noKindBody} }`,
			...nonFamilyInterfaces,
			noFamilyGrid,
		]
			.filter((part) => part !== "")
			.join("\n");
	};

	const sharedPartNames = [
		"ArticleEvidence",
		"AttestationMember",
		"SurfaceFeatures",
		"SurfaceSpelling",
		"VariantTag",
	] as const;

	// Each shared part is passed as its own ExternalOutputTypes entry so each
	// language file imports only the shared parts it actually references.
	const externalParts: ExternalOutputTypes[] = sharedPartNames.map(
		(name) => ({
			import: `/*UNIT_PART:${name}*/`,
			artifact: compiled,
			types: { [name]: name },
			typePreservingOperations,
		}),
	);
	const externalShapes = new Set(
		sharedPartNames.map((name) =>
			emitInlineOutputType({
				artifact: compiled,
				root: name,
				typePreservingOperations,
			}),
		),
	);

	return { emitSource, externalParts, externalShapes };
}

type TypeRegistry = {
	readonly artifact: Artifact;
	readonly roots: Record<string, Constraint>;
	readonly register: (name: string, rootKey: string) => void;
};

type SyncretismMap = Record<
	SyncretizableUnitKindName,
	Map<string, { syncretism: string; view: string }>
>;

function registerSharedEvidenceTypes(
	langPascal: string,
	languageRoutes: readonly SourceRoute[],
	registry: TypeRegistry,
	externalShapes: ReadonlySet<string>,
	typePreservingOperations: readonly string[],
): void {
	const evidenceRefs = new Map<string, { field: string; count: number }>();
	for (const route of languageRoutes) {
		const root = registry.roots[`Attestation/${route.key}`];
		if (!root) continue;
		const shape = objectConstraint(registry.artifact, root)[1];
		for (const [field, constraint] of Object.entries(shape)) {
			if (STANDARD_ATTESTATION_FIELDS.has(field)) continue;
			const refId = unwrapNullableOrOptionalRef(
				registry.artifact,
				constraint,
			);
			if (!refId) continue;
			const existing = evidenceRefs.get(refId);
			if (existing) existing.count += 1;
			else evidenceRefs.set(refId, { field, count: 1 });
		}
	}
	const fieldCounts = new Map<string, number>();
	for (const [refId, info] of evidenceRefs) {
		if (info.count < 2) continue;
		const key = `__evidence/${refId}`;
		registry.roots[key] = ["ref", refId];
		const shape = emitInlineOutputType({
			artifact: registry.artifact,
			root: key,
			typePreservingOperations,
		});
		if (externalShapes.has(shape)) {
			delete registry.roots[key];
			continue;
		}
		const seen = (fieldCounts.get(info.field) ?? 0) + 1;
		fieldCounts.set(info.field, seen);
		const suffix = seen === 1 ? "" : String(seen);
		registry.register(
			`${langPascal}${pascalWord(info.field)}${suffix}`,
			key,
		);
	}
}

function registerRouteSyncretismTypes(
	route: SourceRoute,
	kind: SyncretizableUnitKindName,
	rootKey: string,
	root: Constraint,
	registry: TypeRegistry,
	syncretisms: SyncretismMap,
): boolean {
	const [_, shape, policy] = objectConstraint(registry.artifact, root);
	if (!shape.syncretic || !shape.syncretized) return false;
	const prefix = routeTypePrefix(route);
	const syncreticInner = unwrapOptional(registry.artifact, shape.syncretic);
	const syncretizedInner = unwrapOptional(
		registry.artifact,
		shape.syncretized,
	);
	const syncretizedTuple = deref(registry.artifact, syncretizedInner);
	if (
		syncretizedTuple[0] === "tuple" &&
		syncretizedTuple[1][0]?.[0] === "ref"
	) {
		const plainKey = `__plain/${rootKey}`;
		registry.roots[plainKey] = syncretizedTuple[1][0];
		registry.register(`${prefix}Plain${kind}`, plainKey);
	}
	if (syncreticInner[0] === "ref") {
		const syncreticKey = `__syncretic/${rootKey}`;
		registry.roots[syncreticKey] = syncreticInner;
		registry.register(`${prefix}${kind}Syncretic`, syncreticKey);
	}
	const syncretismKey = `__syncretism/${rootKey}`;
	registry.roots[syncretismKey] = [
		"object",
		{
			...shape,
			syncretic: syncreticInner,
			syncretized: syncretizedInner,
		},
		policy,
	];
	const syncretismName = `${prefix}${kind}Syncretism`;
	const { syncretized: _omitted, ...withoutUnits } = shape;
	const viewKey = `__syncretismView/${rootKey}`;
	registry.roots[viewKey] = [
		"object",
		{ ...withoutUnits, syncretic: syncreticInner },
		policy,
	];
	const viewName = `${prefix}${kind}SyncretismView`;
	syncretisms[kind].set(route.key, {
		syncretism: syncretismName,
		view: viewName,
	});
	registry.register(`${prefix}${kind}`, rootKey);
	registry.register(syncretismName, syncretismKey);
	registry.register(viewName, viewKey);
	return true;
}

function indexRoutesByFamily(
	routes: readonly SourceRoute[],
): Map<string, Map<string, SourceRoute>> {
	const byFamily = new Map<string, Map<string, SourceRoute>>();
	for (const route of routes) {
		let byKind = byFamily.get(route.family);
		if (!byKind) {
			byKind = new Map();
			byFamily.set(route.family, byKind);
		}
		byKind.set(route.kind, route);
	}
	return byFamily;
}

function emitLanguageFamilyGrid(options: {
	gridName: string;
	interfacePrefix: string;
	families: readonly string[];
	allKinds: readonly string[];
	familyKinds: ReadonlyMap<string, readonly string[]>;
	routesByFamily: ReadonlyMap<string, ReadonlyMap<string, SourceRoute>>;
	importedParts: Set<string>;
	leafFor: (route: SourceRoute) => string | undefined;
}): string {
	const {
		gridName,
		interfacePrefix,
		families,
		allKinds,
		familyKinds,
		routesByFamily,
		importedParts,
		leafFor,
	} = options;
	const familyDecls: string[] = [];
	const familyEntries: string[] = [];
	for (const family of families) {
		const byKind = routesByFamily.get(family);
		const familyDomain = familyKinds.get(family) ?? [];
		const leaves = familyDomain.map((kind) => {
			const route = byKind?.get(kind);
			return [kind, route ? leafFor(route) : undefined] as const;
		});
		if (leaves.every(([, value]) => value === undefined)) {
			importedParts.add("NoKind");
			familyEntries.push(`${family}: NoKind;`);
			continue;
		}
		const hasMissingKinds = familyDomain.length < allKinds.length;
		const extendsClause = hasMissingKinds
			? ` extends Non${family}Kinds`
			: "";
		if (hasMissingKinds) importedParts.add(`Non${family}Kinds`);
		const familyInterface = `${interfacePrefix}${family}`;
		familyDecls.push(
			`interface ${familyInterface}${extendsClause} { ${leaves.map(([kind, value]) => `${kind}: ${value ?? "never"};`).join(" ")} }`,
		);
		familyEntries.push(`${family}: ${familyInterface};`);
	}
	return [
		...familyDecls,
		`export interface ${gridName} { ${familyEntries.join(" ")} }`,
	].join("\n");
}

/**
 * Builds one language's `src/generated/languages/<lang>/units.ts`: deduplicated
 * named route types, `UnitMap`, O(1) `RouteKeyGrid`, flat `LemmaRoute` /
 * `UnitRoute` unions, and flat Syncretism / SyncretismView grids for languages
 * whose schemas allow Syncretisms.
 */
export function buildLanguageUnits(options: {
	language: string;
	languageRoutes: readonly SourceRoute[];
	kinds: readonly UnitKindName[];
	families: readonly string[];
	allKinds: readonly string[];
	familyKinds: ReadonlyMap<string, readonly string[]>;
	languageCompiled: Artifact;
	externalParts: readonly ExternalOutputTypes[];
	externalShapes: ReadonlySet<string>;
	typePreservingOperations: readonly string[];
}): { source: string; metadata: LanguageUnitMetadata } {
	const {
		language,
		languageRoutes,
		kinds,
		families,
		allKinds,
		familyKinds,
		languageCompiled,
		externalParts,
		externalShapes,
		typePreservingOperations,
	} = options;
	const langPascal = pascalLanguage(language);
	const roots: Record<string, Constraint> = { ...languageCompiled.roots };
	const typeArtifact: Artifact = {
		definitions: languageCompiled.definitions,
		roots,
	};
	const exports: Record<string, string> = {};
	const unexported: string[] = [];
	const registry: TypeRegistry = {
		artifact: typeArtifact,
		roots,
		register(name, rootKey) {
			if (Object.hasOwn(exports, name))
				throw Error(`Duplicate generated type name ${name}`);
			exports[name] = rootKey;
			unexported.push(name);
		},
	};

	registerSharedEvidenceTypes(
		langPascal,
		languageRoutes,
		registry,
		externalShapes,
		typePreservingOperations,
	);

	const syncretisms: SyncretismMap = {
		Lemma: new Map(),
		Surface: new Map(),
	};

	for (const route of languageRoutes) {
		const prefix = routeTypePrefix(route);
		for (const kind of kinds) {
			const rootKey = `${kind}/${route.key}`;
			const root = roots[rootKey];
			if (!root) throw Error(`Missing compiled root ${rootKey}`);
			if (
				(kind === "Lemma" || kind === "Surface") &&
				registerRouteSyncretismTypes(
					route,
					kind,
					rootKey,
					root,
					registry,
					syncretisms,
				)
			) {
				continue;
			}
			registry.register(`${prefix}${kind}`, rootKey);
		}
	}

	const rawTypes = emitValidationOutputTypes({
		artifact: typeArtifact,
		exports,
		unexported,
		typePreservingOperations,
		external: externalParts,
	});

	const importedParts = new Set<string>(["UnitKind"]);
	const typeDeclarations = rawTypes
		.split("\n")
		.filter((line) => {
			const match = /^\/\*UNIT_PART:([A-Za-z0-9_]+)\*\/$/.exec(line);
			if (match?.[1]) {
				importedParts.add(match[1]);
				return false;
			}
			return true;
		})
		.join("\n");

	const routesByFamily = indexRoutesByFamily(languageRoutes);
	const emitFamilyGrid = (
		gridName: string,
		interfacePrefix: string,
		leafFor: (route: SourceRoute) => string | undefined,
	) =>
		emitLanguageFamilyGrid({
			gridName,
			interfacePrefix,
			families,
			allKinds,
			familyKinds,
			routesByFamily,
			importedParts,
			leafFor,
		});

	const unitMapEntries = languageRoutes.map((route) => {
		const prefix = routeTypePrefix(route);
		const fields = kinds
			.map((kind) => `${kind}: ${prefix}${kind};`)
			.join(" ");
		return `${JSON.stringify(route.key)}: { ${fields} };`;
	});

	const routeKeyGrid = emitFamilyGrid(
		"RouteKeyGrid",
		`${langPascal}RouteKey`,
		(route) => JSON.stringify(route.key),
	);

	const lemmaRoute = `export type ${langPascal}LemmaRoute = ${languageRoutes
		.map(
			(route) =>
				`{ language: ${JSON.stringify(route.language)}; family: ${JSON.stringify(route.family)}; kind: ${JSON.stringify(route.kind)} }`,
		)
		.join(" | ")};`;

	const unitRoute = `export type ${langPascal}UnitRoute = ${languageRoutes
		.map(
			(route) =>
				`{ language: ${JSON.stringify(route.language)}; family: ${JSON.stringify(route.family)}; kind: ${JSON.stringify(route.kind)}; unitKind: UnitKind }`,
		)
		.join(" | ")};`;

	const hasLemmaSyncretism = syncretisms.Lemma.size > 0;
	const hasSurfaceSyncretism = syncretisms.Surface.size > 0;
	const syncretismDecls: string[] = [];
	if (hasLemmaSyncretism) {
		syncretismDecls.push(
			emitFamilyGrid(
				"LemmaSyncretismGrid",
				`${langPascal}LemmaSyncretism`,
				(route) => syncretisms.Lemma.get(route.key)?.syncretism,
			),
			emitFamilyGrid(
				"LemmaSyncretismViewGrid",
				`${langPascal}LemmaSyncretismView`,
				(route) => syncretisms.Lemma.get(route.key)?.view,
			),
		);
	}
	if (hasSurfaceSyncretism) {
		syncretismDecls.push(
			emitFamilyGrid(
				"SurfaceSyncretismGrid",
				`${langPascal}SurfaceSyncretism`,
				(route) => syncretisms.Surface.get(route.key)?.syncretism,
			),
			emitFamilyGrid(
				"SurfaceSyncretismViewGrid",
				`${langPascal}SurfaceSyncretismView`,
				(route) => syncretisms.Surface.get(route.key)?.view,
			),
		);
	}

	const importLine = `import type { ${[...importedParts].toSorted().join(", ")} } from "../../unit-parts.js";`;
	const source = [
		"// Generated from canonical Zod unit schemas. Run bun run generate.",
		importLine,
		typeDeclarations,
		`export interface UnitMap { ${unitMapEntries.join("\n")} }`,
		routeKeyGrid,
		lemmaRoute,
		unitRoute,
		...syncretismDecls,
	].join("\n");

	return {
		source,
		metadata: { hasLemmaSyncretism, hasSurfaceSyncretism },
	};
}

/**
 * Builds `src/generated/units.ts`: the public cross-language unit type algebra
 * backed by precomputed O(1) indexed lookup maps instead of runtime-checked
 * conditional/mapped/template-literal scans over `UnitMap`.
 */
export function buildUnitsIndex(options: {
	languages: readonly string[];
	routes: readonly SourceRoute[];
	kinds: readonly UnitKindName[];
	families: readonly string[];
	languageMeta: ReadonlyMap<string, LanguageUnitMetadata>;
	needsNoFamilyGrid: boolean;
}): string {
	const {
		languages,
		routes,
		kinds,
		families,
		languageMeta,
		needsNoFamilyGrid,
	} = options;

	const languageImports = languages.map((language) => {
		const prefix = pascalLanguage(language);
		const meta = languageMeta.get(language);
		const items = [
			`${prefix}LemmaRoute`,
			`${prefix}UnitRoute`,
			...(meta?.hasLemmaSyncretism
				? [
						`LemmaSyncretismGrid as ${prefix}LemmaSyncretismGrid`,
						`LemmaSyncretismViewGrid as ${prefix}LemmaSyncretismViewGrid`,
					]
				: []),
			`RouteKeyGrid as ${prefix}RouteKeyGrid`,
			...(meta?.hasSurfaceSyncretism
				? [
						`SurfaceSyncretismGrid as ${prefix}SurfaceSyncretismGrid`,
						`SurfaceSyncretismViewGrid as ${prefix}SurfaceSyncretismViewGrid`,
					]
				: []),
			`UnitMap as ${prefix}UnitMap`,
		];
		return `import type { ${items.join(", ")} } from "./languages/${language}/units.js";`;
	});

	const unitPartImports = [
		...(needsNoFamilyGrid ? ["NoFamilyGrid"] : []),
		"UnitKind",
		"VariantTag",
	];

	const unitMapExtends = languages
		.map((language) => `${pascalLanguage(language)}UnitMap`)
		.join(", ");

	const familyMapEntries = languages.map((language) => {
		const langFamilies = [
			...new Set(
				routes
					.filter((route) => route.language === language)
					.map((route) => route.family),
			),
		].toSorted();
		return `${language}: ${langFamilies.map((family) => JSON.stringify(family)).join(" | ")};`;
	});

	const kindMapEntries = languages.map((language) => {
		const familyEntries = families.map((family) => {
			const langKinds = [
				...new Set(
					routes
						.filter(
							(route) =>
								route.language === language &&
								route.family === family,
						)
						.map((route) => route.kind),
				),
			].toSorted();
			return `${family}: ${langKinds.length > 0 ? langKinds.map((kind) => JSON.stringify(kind)).join(" | ") : "never"};`;
		});
		return `${language}: { ${familyEntries.join(" ")} };`;
	});

	const routeKeyGrid = `interface RouteKeyGrid { ${languages.map((language) => `${language}: ${pascalLanguage(language)}RouteKeyGrid;`).join(" ")} }`;

	const syncretismEntry = (
		unitKind: SyncretizableUnitKindName,
		kind: "Syncretism" | "SyncretismView",
	) =>
		languages
			.map((language) => {
				const meta = languageMeta.get(language);
				const hasIt =
					unitKind === "Lemma"
						? meta?.hasLemmaSyncretism
						: meta?.hasSurfaceSyncretism;
				return `${language}: ${hasIt ? `${pascalLanguage(language)}${unitKind}${kind}Grid` : "NoFamilyGrid"};`;
			})
			.join(" ");

	return [
		"// Generated from canonical Zod unit schemas. Run bun run generate.",
		...languageImports,
		`import type { ${unitPartImports.join(", ")} } from "./unit-parts.js";`,
		"export type { UnitKind, VariantTag };",
		`export interface UnitMap extends ${unitMapExtends} {}`,
		`export type Language = ${languages.map((language) => JSON.stringify(language)).join(" | ")};`,
		`interface FamilyMap { ${familyMapEntries.join(" ")} }`,
		"export type Family<L extends Language = Language> = FamilyMap[L];",
		`interface KindMap { ${kindMapEntries.join(" ")} }`,
		"export type Kind<L extends Language = Language, F extends Family<L> = Family<L>> = KindMap[L][F];",
		routeKeyGrid,
		"type RouteKey<K> = [K] extends [keyof UnitMap] ? K : never;",
		"export type Unit<U extends UnitKind = UnitKind, L extends Language = Language, F extends Family<L> = Family<L>, K extends Kind<L, F> = Kind<L, F>> = UnitMap[RouteKey<RouteKeyGrid[L][F][K]>][U];",
		...kinds.map(
			(kind) =>
				`export type ${kind}<L extends Language = Language, F extends Family<L> = Family<L>, K extends Kind<L, F> = Kind<L, F>> = { [P in L]: UnitMap[RouteKey<RouteKeyGrid[P][F][K]>][${JSON.stringify(kind)}]; }[L];`,
		),
		"/** The Unit Kinds that carry features, so a route may give them Syncretisms (system ADR 0046). Reading and Attestation reach one through their Lemma or Surface. */",
		'type SyncretizableUnitKind = "Lemma" | "Surface";',
		`interface SyncretismGrid { Lemma: { ${syncretismEntry("Lemma", "Syncretism")} }; Surface: { ${syncretismEntry("Surface", "Syncretism")} }; }`,
		`interface SyncretismViewGrid { Lemma: { ${syncretismEntry("Lemma", "SyncretismView")} }; Surface: { ${syncretismEntry("Surface", "SyncretismView")} }; }`,
		"/** A Syncretism with its units (system ADR 0046): `syncretic` names the features its units disagree on and `syncretized` holds them. Only routes whose schema allows one have it. */",
		"export type Syncretism<U extends SyncretizableUnitKind = SyncretizableUnitKind, L extends Language = Language, F extends Family<L> = Family<L>, K extends Kind<L, F> = Kind<L, F>> = SyncretismGrid[U][L][F][K];",
		"/** A Syncretism without its units: what a classifier answers. It keeps `syncretic`, so it has the Syncretism's identity (system ADR 0046). */",
		"export type SyncretismView<U extends SyncretizableUnitKind = SyncretizableUnitKind, L extends Language = Language, F extends Family<L> = Family<L>, K extends Kind<L, F> = Kind<L, F>> = SyncretismViewGrid[U][L][F][K];",
		"/** A Lemma's route: one member per route, so a value keeps its `family` and `kind` together. */",
		`export type LemmaRoute = ${languages.map((language) => `${pascalLanguage(language)}LemmaRoute`).join(" | ")};`,
		`export type UnitRoute = ${languages.map((language) => `${pascalLanguage(language)}UnitRoute`).join(" | ")};`,
		"// Distributes over R without re-checking each route against UnitRoute,",
		"// while keeping unitKind last so a generic unitKind stays correlated.",
		'export type ParsedUnit<R extends UnitRoute = UnitRoute> = R extends unknown ? { [U in R["unitKind"]]: { unitKind: U; language: R["language"]; family: R["family"]; kind: R["kind"]; value: UnitMap[RouteKeyGrid[R["language"]][R["family"]][R["kind"]]][U]; }; }[R["unitKind"]] : never;',
	].join("\n");
}
