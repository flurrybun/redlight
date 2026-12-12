import { BooruIdSchema } from "#lib/api/schemas.ts";
import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";

export const load = (({ params }) => {
	const res = BooruIdSchema.optional().safeParse(params.booru);

	if (!res.success) {
		redirect(302, "/");
	}

	return { booru: res.data };
}) satisfies PageLoad;
