import { goto } from "$app/navigation";
import { page, type ReadonlyURLSearchParams } from "$app/state";
import type { ResolvedPathname } from "$app/types";
import type { z } from "zod";

type Parsed<S extends z.ZodType<object>> = z.core.output<S>;

export default class UrlParams<S extends z.ZodType<object>> {
	private schema: S;
	private encode: (value: Parsed<S>) => string;
	private resolvePath: (search: string) => ResolvedPathname;
	// eslint-disable-next-line @typescript-eslint/non-nullable-type-assertion-style
	private value = $state<Parsed<S>>() as Parsed<S>;

	private lastSearch = "";
	private queued = Promise.resolve();
	private pushPending = false;

	constructor(
		schema: S,
		encode: (value: Parsed<S>) => string,
		resolvePath: (search: string) => ResolvedPathname
	) {
		this.schema = schema;
		this.encode = encode;
		this.resolvePath = resolvePath;
		this.value = this.parse(page.url.searchParams);
		this.lastSearch = this.encode(this.value);

		$effect(() => {
			this.reconcile(page.url.searchParams);
		});

		$effect(() => {
			const onPopState = () => {
				// eslint-disable-next-line svelte/prefer-svelte-reactivity
				this.reconcile(new URLSearchParams(location.search));
			};
			window.addEventListener("popstate", onPopState);
			return () => {
				window.removeEventListener("popstate", onPopState);
			};
		});
	}

	get current(): Parsed<S> {
		return this.value;
	}

	toString(): string {
		return this.encode(this.value);
	}

	set(update: Partial<Parsed<S>>) {
		this.value = { ...this.value, ...update };
		this.lastSearch = this.encode(this.value);
		this.syncUrl();
	}

	private syncUrl() {
		if (this.pushPending) return;

		this.pushPending = true;
		this.queued = this.queued
			.then(() => {
				this.pushPending = false;
				const search = this.encode(this.value);
				this.lastSearch = search;

				if (location.search === (search ? `?${search}` : "")) return;
				return goto(this.resolvePath(search), { shallow: true });
			})
			.catch((error: unknown) => {
				console.error("UrlParams: failed to sync URL", error);
			});
	}

	private reconcile(searchParams: ReadonlyURLSearchParams) {
		const parsed = this.parse(searchParams);
		const search = this.encode(parsed);

		if (search === this.lastSearch) return;

		this.lastSearch = search;
		this.value = parsed;
	}

	private parse(searchParams: ReadonlyURLSearchParams): Parsed<S> {
		const result = this.schema.safeParse(Object.fromEntries(searchParams));
		return result.success ? result.data : this.schema.parse({});
	}
}
