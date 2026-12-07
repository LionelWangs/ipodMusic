declare module "NeteaseCloudMusicApi" {
  interface ApiResult<T = Record<string, unknown>> {
    status: number;
    body: T;
    cookie?: string[];
  }

  type ApiQuery = Record<string, string | number | boolean | undefined>;

  export function login_qr_key(query?: ApiQuery): Promise<ApiResult>;
  export function login_qr_create(query: ApiQuery): Promise<ApiResult>;
  export function login_qr_check(query: ApiQuery): Promise<ApiResult>;
  export function login_status(query: ApiQuery): Promise<ApiResult>;
  export function user_playlist(query: ApiQuery): Promise<ApiResult>;
  export function playlist_detail(query: ApiQuery): Promise<ApiResult>;
  export function search(query: ApiQuery): Promise<ApiResult>;
  export function recommend_songs(query: ApiQuery): Promise<ApiResult>;
  export function song_url(query: ApiQuery): Promise<ApiResult>;
}
