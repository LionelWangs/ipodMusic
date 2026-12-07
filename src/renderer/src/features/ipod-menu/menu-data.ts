export type IpodRoute =
  | "root"
  | "now-playing"
  | "music"
  | "discover"
  | "playlists"
  | "favorites"
  | "search"
  | "account"
  | "settings"
  | "songs"
  | "albums"
  | "artists"
  | "recently-played"
  | "playlist-tracks";

export interface IpodMenuItem {
  label: string;
  route: IpodRoute;
}

export const ROOT_MENU_ITEMS = [
  { label: "Now Playing", route: "now-playing" },
  { label: "Music", route: "music" },
  { label: "Discover", route: "discover" },
  { label: "Playlists", route: "playlists" },
  { label: "Favorites", route: "favorites" },
  { label: "Search", route: "search" },
  { label: "Account", route: "account" },
  { label: "Settings", route: "settings" },
] as const satisfies readonly IpodMenuItem[];

export const MUSIC_MENU_ITEMS = [
  { label: "Songs", route: "songs" },
  { label: "Albums", route: "albums" },
  { label: "Artists", route: "artists" },
  { label: "Recently Played", route: "recently-played" },
] as const satisfies readonly IpodMenuItem[];

const MENU_BY_ROUTE: Partial<
  Record<IpodRoute, readonly IpodMenuItem[]>
> = {
  root: ROOT_MENU_ITEMS,
  music: MUSIC_MENU_ITEMS,
};

export function getMenuItems(route: IpodRoute): readonly IpodMenuItem[] {
  return MENU_BY_ROUTE[route] ?? [];
}

export function getRouteTitle(route: IpodRoute): string {
  if (route === "root") {
    return "iPod";
  }

  if (route === "playlist-tracks") {
    return "Tracks";
  }

  const title = [...ROOT_MENU_ITEMS, ...MUSIC_MENU_ITEMS].find(
    (item) => item.route === route,
  )?.label;

  return title ?? "iPod";
}

