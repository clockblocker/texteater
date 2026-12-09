import "./support/dom";
import { expect, test } from "bun:test";
import { RegistryProvider } from "@effect/atom-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { ConvexProvider, ConvexReactClient } from "convex/react";

// Electron supplies its real custom origin and loopback endpoint through the preload.
Object.defineProperty(window, "location", {
	configurable: true,
	value: new URL("texteater://app/"),
});
Object.defineProperty(window, "tfDesktop", {
	configurable: true,
	value: { convexUrl: "http://127.0.0.1:12345" },
});

async function renderGate(authRequired: boolean) {
	const { AuthGate } = await import("../src/components/auth-gate");
	const { convexQuery } = await import("@convex-dev/react-query");
	const { api } = await import("../convex/_generated/api");
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: {
				staleTime: Infinity,
				queryFn: () =>
					Promise.reject(new Error("Expected cached flags")),
			},
		},
	});
	queryClient.setQueryData(
		convexQuery(api.deploymentFlags.get, {}).queryKey,
		{ authRequired },
	);
	const client = new ConvexReactClient("http://127.0.0.1:12345");
	try {
		return render(
			<ConvexProvider client={client}>
				<RegistryProvider>
					<QueryClientProvider client={queryClient}>
						<AuthGate>
							<main>Local Library</main>
						</AuthGate>
					</QueryClientProvider>
				</RegistryProvider>
			</ConvexProvider>,
		);
	} finally {
		await client.close();
	}
}

test("the desktop custom origin can open its local Library without web authentication", async () => {
	const view = await renderGate(false);
	expect(view.getByRole("main").textContent).toBe("Local Library");
});

test("the workspace stays closed when a backend requires unavailable authentication", async () => {
	const view = await renderGate(true);
	expect(view.queryByRole("main")).toBeNull();
	expect(view.getByRole("alert").textContent).toContain("not configured");
});
