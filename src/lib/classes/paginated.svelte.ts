import type { ApiError } from "#lib/api/types.ts";
import { uniqBy } from "#lib/utils/array.ts";
import { browser } from "$app/env";
import type { ResultAsync } from "neverthrow";

export default class Paginated<T> {
	items = $state<T[]>([]);
	error = $state<ApiError | undefined>(undefined);
	loading = $state(false);
	finished = $state(false);

	private page = 1;

	private fetch: (page?: number, items?: T[]) => ResultAsync<T[], ApiError>;
	private identifier: (item: T) => unknown;

	constructor(options: {
		fetch: (page?: number, items?: T[]) => ResultAsync<T[], ApiError>;
		identifier: (item: T) => unknown;
	}) {
		this.fetch = options.fetch;
		this.identifier = options.identifier;

		if (browser) this.loadNext();
	}

	loadNext() {
		if (this.loading || this.finished) return;

		this.loading = true;
		this.error = undefined;

		void this.fetch(this.page, this.items).match(
			(items) => {
				this.items = uniqBy([...this.items, ...items], this.identifier);
				this.loading = false;
				this.finished = items.length === 0;
				this.page += 1;
			},
			(error) => {
				this.error = error;
				this.loading = false;
			}
		);
	}
}
