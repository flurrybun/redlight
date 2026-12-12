import { BooruIdSchema, DEFAULT_BOORU_ID } from "#lib/api/schemas.ts";
import type { PageLoad } from "./$types";

export const load = (({ params }) => {
	return {
		booru: BooruIdSchema.optional().safeParse(params.booru).data ?? DEFAULT_BOORU_ID
	};
}) satisfies PageLoad;
