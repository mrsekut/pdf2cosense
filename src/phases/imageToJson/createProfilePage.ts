import { Effect, Schema } from 'effect';
import { HttpClient } from 'effect/http';
import type { Page } from '../../services/Cosense/types.ts';

/**
 * Cosense API からプロファイルページを取得
 */

export const createProfilePage = (cosenseProfilePage: string) =>
  Effect.gen(function* () {
    const text = yield* fetchPageText(cosenseProfilePage);
    const lines = text.split('\n');

    return {
      title: lines[0] ?? '',
      lines,
    } satisfies Page;
  });

// ページ詳細の JSON API (/api/pages/:project/:title) は未ログインだと 404 になるため、
// 本文だけを返す /text を使う。1 行目がタイトルになる
const fetchPageText = (cosenseProfilePage: string) =>
  Effect.gen(function* () {
    // 2xx 以外のステータスもエラーとして扱う
    const client = (yield* HttpClient.HttpClient).pipe(
      HttpClient.filterStatusOk,
    );
    const response = yield* client.get(
      `https://scrapbox.io/api/pages/${cosenseProfilePage}/text`,
    );
    return yield* response.text;
  }).pipe(
    Effect.mapError(
      cause =>
        new CreateProfileError({
          message: `Failed to fetch profile page: ${cosenseProfilePage}`,
          cause,
        }),
    ),
  );

class CreateProfileError extends Schema.TaggedError<CreateProfileError>()(
  'CreateProfileError',
  {
    message: Schema.String,
    cause: Schema.optional(Schema.Unknown),
  },
) {}
