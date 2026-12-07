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
  { label: "正在播放", route: "now-playing" },
  { label: "音乐", route: "music" },
  { label: "发现", route: "discover" },
  { label: "歌单", route: "playlists" },
  { label: "我喜欢的", route: "favorites" },
  { label: "搜索", route: "search" },
  { label: "账号", route: "account" },
  { label: "设置", route: "settings" },
] as const satisfies readonly IpodMenuItem[];

export const MUSIC_MENU_ITEMS = [
  { label: "歌曲", route: "songs" },
  { label: "专辑", route: "albums" },
  { label: "歌手", route: "artists" },
  { label: "最近播放", route: "recently-played" },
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
    return "曲目";
  }

  const title = [...ROOT_MENU_ITEMS, ...MUSIC_MENU_ITEMS].find(
    (item) => item.route === route,
  )?.label;

  return title ?? "iPod";
}

