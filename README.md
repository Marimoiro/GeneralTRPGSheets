# GeneralTRPGSheets

TRPG ごとに JSON Schema・編集ビュー・表示ビューを定義できる、汎用キャラクターシートの開発環境です。

## ローカルで試す

Node.js 22 LTS と npm を用意し、リポジトリのルートから実行します。

```sh
npm ci
npm run dev
```

ターミナルに表示される URL を開き、システム一覧からシステムを選びます。そのシステムのシート一覧からキャラクターシートを開けます。編集した値は「表示」に反映されます。入力はプレビュー用で、ページを閉じると消えます。

```sh
npm test
npm run build
```

## 新しいシステムを書く

`sheet-kit/systems/adventurer/` を別名のフォルダにコピーして、次のファイルを編集します。フォルダは自動検出されます。

| ファイル | 内容 |
| --- | --- |
| `system.json` | 一意の ID、名前、版番号、初期データ |
| `schema.yml` | YAML で記述するシートデータの JSON Schema |
| `edit.view.json` | 編集ビュー |
| `display.view.json` | 表示ビュー |
| `view.yml` | 編集・表示で共用するビュー。DX3rdのサンプルで使用 |

ビューは `section`、`row`、`col`、`field`、`table` のほかに、`parameters`、`layout`、`profile` を使えます。入力の型は `text`、`number`、`textarea`。表の列は `text` または `number`。フィールド参照はデータ直下のキーに対応します。任意の HTML・JavaScript は実行しません。

## ローカルのシート一覧に追加する

`apps/local/src/index.yml` で、`system.json` のシステムIDの下にシートのIDと表示名を並べます。IDはシステム内で一意にします。各シートはシステムの初期データから始まり、編集中の値はシートごとに保持されます。

```yaml
adventurer:
  - id: sample-adventurer
    name: サンプル冒険者
```

## ディレクトリ構成

- `sheet-kit/`: Web 版にもそのまま持ち込める共通パッケージ。ホストは公開入口から `SheetView` などを利用し、Vue・Vite と Tailwind の設定でキットのソースを読み込みます。保存や画像は `SheetRepository`・`AssetRepository` の型のみ。
- `apps/local/`: ローカル開発プレビュー。システム切り替えと入力途中の状態を持ちます。

ファイル保存、画像の保存・表示、認証、Web API はこの初期構成に含みません。
