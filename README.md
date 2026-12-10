# GeneralTRPGSheets

TRPG ごとに JSON Schema・編集ビュー・表示ビューを定義できる、汎用キャラクターシートの開発環境です。

## ローカルで試す

Node.js 22 LTS と npm を用意し、リポジトリのルートから実行します。

```sh
npm ci
npm run dev
```

ターミナルに表示される URL を開きます。サンプルを選び、編集した値が「表示」に反映されることを確認できます。

```sh
npm test
npm run build
```

## 新しいシステムを書く

`sheet-kit/systems/adventurer/` を別名のフォルダにコピーして、次のファイルを編集します。フォルダは自動検出されます。

| ファイル | 内容 |
| --- | --- |
| `system.json` | 一意の ID、名前、版番号、初期データ |
| `schema.json` | シートデータの JSON Schema |
| `edit.view.json` | 編集ビュー |
| `display.view.json` | 表示ビュー |

ビューは `section`、`row`、`col`、`field`、`table` の組み合わせです。入力の型は `text`、`number`、`textarea`。表の列は `text` または `number`。今のフィールド参照はデータ直下のキーに対応します。任意の HTML・JavaScript は実行しません。

## ディレクトリ構成

- `sheet-kit/`: Web 版にもそのまま持ち込める共通パッケージ。ホストは公開入口から `SheetView` などを利用し、Vue・Vite と Tailwind の設定でキットのソースを読み込みます。保存や画像は `SheetRepository`・`AssetRepository` の型のみ。
- `apps/local/`: ローカル開発プレビュー。システム切り替えと入力途中の状態を持ちます。

画像の保存・表示、認証、Web API は未実装です。

## 端末にシートを保存する

- **ブラウザに保存**: IndexedDB にシステム・版ごとに1件保存します。同じブラウザの同じサイトを開き直すと復元します。サイトデータ削除や URL のオリジン変更には引き継がれません。
- **JSONを書き出す / JSONを読み込む**: バックアップや別の端末への移行に使います。読み込めるのは、そのシステムと版の定義がある有効な JSON です。読み込みだけではブラウザ保存を更新しません。

シートは端末内で処理し、サーバーには送信しません。

## GitHub Pages でデモを配信する

リポジトリの Settings → Pages で Source を GitHub Actions に設定し、Actions の **Deploy demo to GitHub Pages** を main で手動実行します。push だけでは公開しません。ワークフローは `/GeneralTRPGSheets/` を配信パスに使います。fork や別名のリポジトリでは `.github/workflows/pages.yml` の `VITE_BASE_PATH` を変更してください。

Pages に載るのはアプリと付属のサンプル定義だけです。利用者が保存したシートは載りません。
