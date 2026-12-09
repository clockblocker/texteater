import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { Button } from "lego";
import {
	DatabaseZapIcon,
	EraserIcon,
	PanelTopCloseIcon,
	UserRoundXIcon,
} from "lucide-react";
import { useId, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { usePendingAction } from "@/hooks/use-pending-action";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { useWorkspaceController } from "@/workspace/workspace-controller";
import { api } from "../../convex/_generated/api";

export function DataControls() {
	const { canCloseAllSheets, closeAllSheets } = useWorkspaceController();
	const data = useDataControls();
	const flags = useQuery(convexQuery(api.deploymentFlags.get, {}));
	return (
		<div className="flex flex-col gap-8">
			<WorkspaceSection
				canCloseAllSheets={canCloseAllSheets}
				onCloseAllSheets={closeAllSheets}
			/>
			<DataSection admin={flags.data?.admin === true} {...data} />
		</div>
	);
}

function WorkspaceSection({
	canCloseAllSheets,
	onCloseAllSheets,
}: {
	canCloseAllSheets: boolean;
	onCloseAllSheets: () => void;
}) {
	const headingId = useId();
	return (
		<section
			aria-labelledby={headingId}
			className="flex flex-col gap-4 border-t border-hairline pt-6"
		>
			<div>
				<h2
					id={headingId}
					className="text-[0.6875rem] leading-none font-semibold tracking-[0.08em] text-ink-faint uppercase select-none"
				>
					Workspace
				</h2>
				<p className="mt-1.5 text-sm leading-relaxed text-ink-muted text-pretty">
					Return to the Library and discard the current Sheet layout.
				</p>
			</div>
			<div>
				<Button
					type="button"
					variant="outline"
					disabled={!canCloseAllSheets}
					onClick={onCloseAllSheets}
				>
					<PanelTopCloseIcon data-icon="inline-start" />
					Close all sheets
				</Button>
			</div>
		</section>
	);
}

function useDataControls() {
	const { closeAllSheets } = useWorkspaceController();
	const visitorId = useAnonymousVisitorId();
	const [notice, setNotice] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const clearSharedData = usePendingAction(api.dataReset.clearSharedData);
	const clearVisitorData = usePendingAction(api.dataReset.clearVisitorData);
	const stripAnalyses = usePendingAction(api.dataReset.stripAnalyses);
	const isBusy =
		clearSharedData.isPending ||
		clearVisitorData.isPending ||
		stripAnalyses.isPending;

	async function handleClearVisitorData() {
		setNotice(null);
		setError(null);
		try {
			const result = await clearVisitorData.run({ visitorId });
			setNotice(`Cleared ${result.deleted} personal records.`);
		} catch (cause) {
			setError(visitorErrorMessage(cause));
		}
	}

	async function handleStripScrollAnalysis() {
		setNotice(null);
		setError(null);
		try {
			const result = await stripAnalyses.run({});
			setNotice(
				`Stripped ${result.removed} analysis records from ${result.strippedScrolls} texts. The texts and their sentences were kept.`,
			);
		} catch (cause) {
			setError(visitorErrorMessage(cause));
		}
	}

	async function handleClearSharedData() {
		setNotice(null);
		setError(null);
		try {
			const result = await clearSharedData.run({});
			// Every Scroll and Note the workspace held is gone with the data.
			closeAllSheets();
			setNotice(`Cleared ${result.deleted} records.`);
		} catch (cause) {
			setError(visitorErrorMessage(cause));
		}
	}

	return {
		notice,
		error,
		isBusy,
		isClearingSharedData: clearSharedData.isPending,
		isClearingVisitorData: clearVisitorData.isPending,
		isStrippingScrollAnalysis: stripAnalyses.isPending,
		handleClearVisitorData,
		handleStripScrollAnalysis,
		handleClearSharedData,
	};
}

function DataSection({
	admin,
	notice,
	error,
	isBusy,
	isClearingSharedData,
	isClearingVisitorData,
	isStrippingScrollAnalysis,
	handleClearVisitorData,
	handleStripScrollAnalysis,
	handleClearSharedData,
}: {
	/** Whether this deployment allows global wipes (TF_ADMIN). */
	admin: boolean;
	notice: string | null;
	error: string | null;
	isBusy: boolean;
	isClearingSharedData: boolean;
	isClearingVisitorData: boolean;
	isStrippingScrollAnalysis: boolean;
	handleClearVisitorData: () => Promise<void>;
	handleStripScrollAnalysis: () => Promise<void>;
	handleClearSharedData: () => Promise<void>;
}) {
	const headingId = useId();
	return (
		<section
			aria-labelledby={headingId}
			className="flex flex-col gap-4 border-t border-hairline pt-6"
		>
			<h2
				id={headingId}
				className="text-[0.6875rem] leading-none font-semibold tracking-[0.08em] text-ink-faint uppercase select-none"
			>
				Data
			</h2>
			<div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
				<ConfirmDialog
					trigger={
						<Button
							type="button"
							variant="outline"
							disabled={isBusy}
						/>
					}
					title="Clear your data?"
					description="This removes only your Encounter history. Shared resolutions and Knowledge stay available."
					confirmLabel="Clear my data"
					onConfirm={() => void handleClearVisitorData()}
				>
					<UserRoundXIcon data-icon="inline-start" />
					{isClearingVisitorData
						? "Clearing your data…"
						: "Clear my data"}
				</ConfirmDialog>
				{admin ? (
					<ConfirmDialog
						trigger={
							<Button
								type="button"
								variant="destructive"
								disabled={isBusy}
							/>
						}
						title="Strip all analyses?"
						description="All texts and sentences remain. Segments, resolutions, encounters, and orphaned readings are removed."
						confirmLabel="Strip analyses"
						onConfirm={() => void handleStripScrollAnalysis()}
					>
						<EraserIcon data-icon="inline-start" />
						{isStrippingScrollAnalysis
							? "Stripping analyses…"
							: "Strip analyses"}
					</ConfirmDialog>
				) : null}
				{admin ? (
					<ConfirmDialog
						trigger={
							<Button
								type="button"
								variant="destructive"
								disabled={isBusy}
							/>
						}
						title="Clear all stored data?"
						description="This removes all texts, sentences, segments, readings, lemmas, relations, knowledge, and encounter history."
						confirmLabel="Clear all data"
						onConfirm={() => void handleClearSharedData()}
					>
						<DatabaseZapIcon data-icon="inline-start" />
						{isClearingSharedData
							? "Clearing all data…"
							: "Clear all data"}
					</ConfirmDialog>
				) : null}
			</div>
			{notice ? (
				<p className="text-sm text-ink-muted" aria-live="polite">
					{notice}
				</p>
			) : null}
			{error ? (
				<p className="text-sm text-destructive" role="alert">
					{error}
				</p>
			) : null}
		</section>
	);
}
