<script lang="ts">
	import { searchPosts } from "#lib/api/client.ts";
	import { type BooruId, DEFAULT_BOORU_ID, UrlParamsSchema } from "#lib/api/schemas.ts";
	import { getAllMetadata } from "#lib/booru/metadata.ts";
	import Paginated from "#lib/classes/paginated.svelte.ts";
	import UrlParams from "#lib/classes/params.svelte.ts";
	import Button from "#lib/components/Button.svelte";
	import ErrorCard from "#lib/components/ErrorCard.svelte";
	import PostList from "#lib/components/PostList.svelte";
	import SearchBar from "#lib/components/SearchBar.svelte";
	import Select from "#lib/components/Select.svelte";
	import Slideshow from "#lib/components/Slideshow.svelte";
	import type { BooruPost } from "#lib/server/booru/types.ts";
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import Image from "@lucide/svelte/icons/image";
	import { ElementSize } from "runed";
	import { untrack } from "svelte";
	import { MediaQuery, SvelteSet } from "svelte/reactivity";
	import type { PageProps } from "./$types";

	let { data }: PageProps = $props();
	let booru = $state<BooruId>(untrack(() => data.booru ?? DEFAULT_BOORU_ID));

	const params = new UrlParams(
		UrlParamsSchema,
		({ q, i }) => {
			// eslint-disable-next-line svelte/prefer-svelte-reactivity
			const search = new URLSearchParams();
			if (q.length > 0) search.set("q", q.join(","));
			if (i >= 0) search.set("i", String(i));
			return search.toString();
		},
		(search) => resolve(`/[[booru]]?${search}`, { booru })
	);

	let tags = $derived(params.current.q);
	let index = $derived(params.current.i);
	let postIndex = $state(params.current.i);

	let posts = $derived(
		new Paginated<BooruPost>({
			fetch: (page) =>
				searchPosts({
					booru,
					tags,
					page,
					limit: 100
				}).map((res) => res.posts),
			identifier: (post) => post.id
		})
	);

	function setSlideshowIndex(index: number) {
		params.set({ i: index });
	}

	function openSlideshow(index: number) {
		postIndex = index;

		document.startViewTransition(() => {
			setSlideshowIndex(index);
		});
	}

	function closeSlideshow() {
		postIndex = index;

		document.startViewTransition(() => {
			setSlideshowIndex(-1);
		});
	}

	let tagSet = new SvelteSet<string>(untrack(() => tags));

	$effect(() => {
		if (tags.length > 0) {
			tagSet.clear();
			tags.forEach((tag) => tagSet.add(tag));
		}
	});

	const isMobile = new MediaQuery("max-width: 767px", false);

	let header = $state<HTMLElement>();
	const headerSize = new ElementSize(() => header);

	let searchBar = $state<{
		focus: () => void;
		blur: () => void;
		commit: () => void;
	}>();

	let isEditing = $state(false);
	let showPosts = $derived(page.params.booru !== undefined || tags.length > 0);

	let isSearchMode = $derived(isEditing && isMobile.current);

	function openSearch() {
		if (!isMobile.current) return;

		isEditing = true;
		searchBar?.focus();
	}

	function closeSearch() {
		isEditing = false;
		searchBar?.blur();
	}

	function onSubmit() {
		searchBar?.commit();

		isEditing = false;
		searchBar?.blur();

		params.set({ q: [...tagSet] });
	}

	function updateUrl() {
		void goto(resolve(`/[[booru]]?${params.toString()}`, { booru }));
	}

	function onKeyDown(event: KeyboardEvent) {
		if (event.key === "Escape" && isSearchMode) closeSearch();
	}

	$effect(() => {
		if (!isSearchMode) return;

		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";

		return () => {
			document.body.style.overflow = previousOverflow;
		};
	});
</script>

<svelte:window onkeydown={onKeyDown} />

{#if index >= 0}
	<Slideshow {posts} {index} {setSlideshowIndex} {closeSlideshow} />
{:else}
	{#if isSearchMode}
		<div class="fixed inset-0 z-40 touch-none bg-void md:hidden" aria-hidden="true"></div>
	{/if}

	<section
		class={[
			"relative flex flex-col items-center justify-center px-2 transition-transform duration-500 ease-out-quint",
			!showPosts && "max-md:min-h-dvh md:translate-y-[calc(50dvh-50%)]"
		]}
	>
		<div class="relative flex w-full flex-col items-center">
			{#if !showPosts}
				<h1 class="pointer-events-none absolute -top-8 text-4xl font-bold tracking-tight text-dim">
					redlight
				</h1>
			{/if}

			<form
				class={[
					"my-16 flex w-180 max-w-full flex-col items-center gap-2 px-2",
					isSearchMode &&
						"max-md:fixed max-md:inset-x-0 max-md:top-0 max-md:z-50 max-md:my-0 max-md:w-full max-md:bg-void max-md:px-2 max-md:pt-[calc(0.5rem+env(safe-area-inset-top))] max-md:pb-2"
				]}
				onsubmit={(event) => {
					event.preventDefault();
					onSubmit();
				}}
				bind:this={header}
			>
				<div class="flex w-full items-start gap-2">
					<SearchBar
						tags={tagSet}
						{booru}
						{onSubmit}
						onFocusIn={openSearch}
						onBack={isSearchMode ? closeSearch : undefined}
						showSubmit={isSearchMode}
						bind:this={searchBar}
					/>
					<Button variant="fluorescent" class="h-input max-md:hidden" type="submit">Search</Button>
				</div>

				<div class="flex w-full justify-start gap-2">
					<Select
						type="single"
						bind:value={
							() => booru,
							(b: BooruId) => {
								booru = b;
								updateUrl();
							}
						}
						items={getAllMetadata().map((booru) => ({
							value: booru.id,
							label: booru.name
						}))}
						placeholder="Select a booru"
						icon={Image}
					/>
				</div>
			</form>
		</div>
	</section>

	{#if showPosts}
		<section class="px-2" inert={isSearchMode}>
			{#if posts.error}
				<ErrorCard error={posts.error} />
			{:else}
				<PostList {posts} {postIndex} {openSlideshow} top={headerSize.height} />
			{/if}
		</section>
	{/if}
{/if}
