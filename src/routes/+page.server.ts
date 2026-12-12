import { DEFAULT_BOORU_ID } from "#lib/api/schemas.ts";
import { redirect } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";

export const load = (() => {
	redirect(302, `/${DEFAULT_BOORU_ID}`);
}) satisfies PageServerLoad;
