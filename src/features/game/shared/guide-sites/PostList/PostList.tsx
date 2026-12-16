import { mount, type MountedRoot } from '@ta-x-page';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { VNode } from 'preact';

import { SitePost, type SitePostProps } from '../SitePost';

import type { ShownPosts } from '../shown-posts';

// The site's list our posts go at the top of, and, where we added it (none was there yet), what takes it away again
export type PlacedList = { list: Element; remove?: () => void };

interface PostListProps {
  // Finds the site's list, or adds it where the site would have it; null if there's nowhere for it. Called as the
  // first post comes
  placeList: () => PlacedList | null;
  // Our posts (each an li), in order
  children: VNode[];
}

// A controller for one of the site's post lists (ul.posts): it puts our posts at the top, in order, and takes them away
// again, with the list if it added it, once the last goes. It renders nothing where it's mounted
export const PostList = ({ placeList, children }: PostListProps) => {
  // Our posts at the top of the list, and the list where we added it
  const postsRef = useRef<MountedRoot | null>(null);
  const placedRef = useRef<PlacedList | null>(null);

  const remove = (): void => {
    postsRef.current?.unmount();
    postsRef.current = null;
    placedRef.current?.remove?.();
    placedRef.current = null;
  };

  useLayoutEffect(() => {
    if (children.length === 0) {
      remove();
      return;
    }

    if (!postsRef.current) {
      placedRef.current = placeList();
      if (!placedRef.current) {
        return;
      }

      const { list } = placedRef.current;
      postsRef.current = mount(null, list, list.firstChild);
    }

    postsRef.current.render(<>{children}</>);
  });
  useLayoutEffect(() => remove, []);

  return null;
};

// A copied post as its feature gives it, the pagination added by SitePosts
export type SectionPost = Omit<SitePostProps, 'pagination'>;

interface SitePostsProps {
  // Each site's copied posts, in the sites' order, with its name for its pagination's labels
  sites: { id: string; label: string; posts: SectionPost[] }[];
  // What's paged through
  noun: 'guide' | 'review';
  placeList: () => PlacedList | null;
  // Which of each site's posts is on show (useShownPosts)
  shownPosts: ShownPosts;
}

// Each site's post on show at the top of the site's list, in the sites' order, with the site's pagination when it has
// several
export const SitePosts = ({ sites, noun, placeList, shownPosts }: SitePostsProps) => (
  <PostList placeList={placeList}>
    {sites.flatMap(({ id, label, posts }) => {
      const page = shownPosts.pageOf(id, posts.length);
      const post = posts.at(page);

      return post
        ? [
            <SitePost
              key={id}
              {...post}
              pagination={
                posts.length > 1
                  ? { page, pages: posts.length, noun, site: label, onPage: (to, bar) => shownPosts.turn(id, to, bar) }
                  : undefined
              }
            />
          ]
        : [];
    })}
  </PostList>
);
