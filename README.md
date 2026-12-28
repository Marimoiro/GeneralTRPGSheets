# GeneralTRPGSheets

[Libシート](https://lib-sheets.com/) のシステム定義とキャラクターシートの編集・閲覧画面を管理するリポジトリです。

TRPG ごとに JSON Schema・編集ビュー・表示ビューを定義できる、汎用キャラクターシートの開発環境です。

## 報告・要望

- [バグを報告](https://github.com/Marimoiro/GeneralTRPGSheets/issues/new?template=02-bug-report.yml)
- [機能の追加・改善を提案](https://github.com/Marimoiro/GeneralTRPGSheets/issues/new?template=03-feature-request.yml)

## ローカルで試す

Node.js 22.22 以降の 22 LTS と npm を用意し、リポジトリのルートから実行します。

```sh
npm ci
npm run dev
```

Quasar CLI が表示する URL を開き、システム一覧とシート一覧からキャラクターシートを開きます。編集した値は「表示」に反映されます。「保存」を押すと、同じブラウザでシートを開き直したときに復元されます。保存先はシート・定義の版ごとに分かれ、旧版で保存した内容も、対応するシートで読み込めます。

```sh
npm test
npm run build
```

## フォルダ構成

- `apps/local/` は Quasar CLI のプロジェクトです。`src/router/` にルート、`src/layouts/` にレイアウト、`src/pages/` に画面、`src/components/` にアプリ内のコンポーネント、`src/css/` にスタイルを置きます。
- `sheet-kit/common/` にシート共通のコンポーネントと型を置き、各ゲームの定義と処理は `sheet-kit/systems/<システムID>/` に置きます。

## 新しいシステムを書く

[シートの追加フォーム](https://github.com/Marimoiro/GeneralTRPGSheets/issues/new?template=01-system-request.yml) から、追加リクエストや作成宣言を送れます。自作シートの PR は [参加ガイド](CONTRIBUTING.md)、掲載内容と AI 利用の確認事項は [Sheet Kit のガイドライン](sheet-kit/README.md) を参照してください。

`sheet-kit/systems/adventurer/` を別名のフォルダにコピーして、次のファイルを編集します。フォルダは自動検出されます。

| ファイル | 内容 |
| --- | --- |
| `system.json` | 一意の ID、名前、カテゴリ、版番号、初期データ |
| `schema.yml` | YAML で記述するシートデータの JSON Schema |
| `edit.view.yml` / `edit.view.json` | 編集ビュー |
| `display.view.yml` / `display.view.json` | 表示ビュー |
| `view.yml` | 編集・表示で共用するビュー |
| `layout.yml` | シート全体の配色、幅、初期表示、見出し |

ビューは `section`、`row`、`col`、`field`、`table` のほかに、`parameters`、`layout`、`profile` を使えます。入力の型は `text`、`number`、`textarea`。表の列は `text` または `number`。フィールド参照はデータ直下のキーに対応します。任意の HTML・JavaScript は実行しません。

[冒険者サンプルの view.yml](sheet-kit/systems/adventurer/view.yml) は、編集・閲覧共通の出発点です。`parameters` の `colSpan` で12分割の項目幅を決め、`layout` で横幅に応じて2列に並べます。表には `presentation: sheet` を指定すると、共通の罫線と編集操作が適用されます。メモは `field` の `input: textarea`、複数の見出し付きメモは `noteSections` で作れます。プロフィールの `section` に `imageGallery: true` を指定すると、ローカルアプリでは画像パネルが広い画面で右に、狭い画面で下に並びます。

Storybook の「シートパーツ / システムの組み立て」で、同じ YAML を使った編集と閲覧の例を確認できます。Vue から組み立てる場合は、パッケージの公開入口から `SheetSurface`、`SheetView`、`ParameterLayout`、`SheetField`、`NoteSections` などを使えます。

`layout.yml` の `theme.palette` には既存テーマ名、`theme.mode` には `light` または `dark` を指定します。`width` は `standard`（既定値）または `wide`、`initialView` は `edit`（既定値）または `display`、`heading` は `sheetName`（既定値）または `characterName` です。

### ビュー設定の用語辞書

新しいパーツやビュー定義を作るときは、同じ意味に対して下表のプロパティ名と値を使います。開発プレビューで追加した `Section` の設定も含みます。

| プロパティ | 値 | 意味 |
| --- | --- | --- |
| `type` | `section` | 見出し付きのブロックに複数のパーツをまとめる |
| `title` | 文字列 | セクションなど、ブロックの見出し |
| `children` | ビューノードの配列 | ブロック内のパーツ。記載順に表示する |
| `collapsible` | `true` / `false` | タイトルで開閉できるか。 `true` の初期状態は開。省略時は `false` |
| `density` | `normal` / `compact` | パーツや入力欄、表の余白の密度。省略時は `normal` |
| `key` | 文字列 | シートデータの参照キー。編集用と表示用で同じ項目を参照するときは共通のキーを使う |
| `label` | 文字列 | 入力項目、表、列などの表示ラベル |
| `caption` | 文字列 | 行内の値に添える短い表示ラベル。項目全体の名前は `label` で指定する |
| `input` | `text` / `number` / `textarea` | 1行の文字列、数値、複数行の文字列をそれぞれ扱う。表の列は `text` と `number` に対応 |
| `options` | 文字列の配列 | 1つだけ選べるラジオボタンの値。記載順に並べる |
| `defaultValue` | 文字列・数値・`null` | 項目の値が未設定または `null` のときに使う値 |
| `align` | `start` / `center` / `end` | 表の列を行方向の始端、中央、終端に揃える |
| 編集・表示モード | `edit` / `display` | シートの入力と読み取り専用表示を切り替える |
| 配色モード | `light` / `dark` | シートのライト配色とダーク配色を切り替える |

設定を追加・変更するときは、既存の項目を再利用できるか確認します。型定義、YAML・JSON、画面に渡す値を照合し、同じプロパティの既定値と動作を揃えます。新しい意味を定義した場合は、実装と一緒にこの表を更新します。

## ローカルのシート一覧に追加する

システム別の一覧には、保存済みのシートを表示します。「新規シート」で作成すると一覧に追加されます。ローカル開発サーバーではリポジトリ直下の `saves.local/` を読み込み、静的配信版ではブラウザの保存領域を読み込みます。

## ディレクトリ構成

- `sheet-kit/`: Web 版にもそのまま持ち込める共通パッケージ。ホストは公開入口から `SheetView` などを利用し、Vue・Vite と Tailwind の設定でキットのソースを読み込みます。保存や画像は `SheetRepository`・`AssetRepository` の型のみ。
- `sheet-kit/common/`: Quasar を使う共通コンポーネント、ビューの描画、保存データの型と検証。
- `sheet-kit/systems/<system-id>/`: システム固有のビュー定義、スキーマ、計算、専用コンポーネント。
- `apps/local/`: ローカル開発プレビュー。シートの選択、入力途中の状態、ブラウザ保存を担当します。

「JSON書き出し」「JSON読み込み」でシートデータを別のブラウザや端末へ移せます。先に同じシステム・定義の版のシートを開いてください。読み込みだけではブラウザに保存しません。画像の保存・表示、認証、Web API はこの初期構成に含みません。

## 認証・認可・保存の差し替え

アプリのルートで `provideSheetRuntime(runtime)` を呼び、セッション、画面上の操作権限、シート保存を渡します。ローカル版は匿名セッションを使い、起動形態に応じてファイルまたは IndexedDB に保存します。

サービス版では `authentication.session` にログイン状態を渡し、`authorization.allows` で一覧・作成・閲覧・編集を制御します。`storage.list`、`load`、`save` はサービスの API を呼び出す実装にできます。保存には画像を含むシート全体が渡ります。サーバー側でも、リクエストごとにログイン状態と操作権限を検証します。

HTTP で保存するホストは、`createHttpSheetStorage('/api/sheets')` を `runtime.storage` に渡せます。同一オリジンのセッション Cookie を利用する想定です。

| リクエスト | 応答 |
| --- | --- |
| `GET /api/sheets` | 閲覧できる `{ id, sheet }` の配列 |
| `GET /api/sheets/{systemId}/{version}/{id}` | シートの JSON。存在しない場合は 404 |
| `PUT /api/sheets/{systemId}/{version}/{id}` | シートの JSON を受け取り、作成または更新。成功時は 2xx |

サーバーは PUT の対象が存在するかに応じて、作成と更新それぞれの権限を検証します。

## GitHub Pages でデモを配信する

リポジトリの Settings → Pages で Source を GitHub Actions に設定し、Actions の **Deploy demo to GitHub Pages** を main で手動実行します。push だけでは公開しません。配信パスは `/GeneralTRPGSheets/` で、シートを開く URL は `#` 付きになります。fork や別名のリポジトリでは `.github/workflows/pages.yml` の `VITE_BASE_PATH` を変更してください。

シートの保存はブラウザ内だけで行い、サーバーには送信しません。

## ライセンス

このリポジトリは [MIT ライセンス](LICENSE) で公開しています。
