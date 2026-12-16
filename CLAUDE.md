# CLAUDE.md

## プロジェクトの目的

TRPG システムの作者が、Vue の実装を書かずに YAML・JSON の定義だけでキャラクターシートを追加できるようにする。技術スタックは Vue 3・TypeScript・Vite・Tailwind CSS・Ajv。起動手順は [README.md](README.md) を参照。

## 変更箇所の目安

- `sheet-kit/systems/<system-id>/`: システム固有の定義。 `system.json`（ID・版・初期値）、`schema.yml`、編集／表示ビューなどを置く。対応するファイル名は README の表を参照。フォルダは自動検出される。冒険者・調査員サンプルから始める。
- `sheet-kit/common/core/`: シート、Blueprint、保存先の型とデータ検証。
- `sheet-kit/common/ui/` と `sheet-kit/common/renderer/`: 共通 UI 部品と、YAML・JSON から編集／表示ビューを組み立てる処理。
- `apps/local/`: Quasar CLI（Vite）の起動口、プレビュー、IndexedDB、JSON の入出力。永続化の操作や通知はここで扱う。

## 設計上の境界

- まずシステムの定義ファイルだけで実現できるか試す。汎用部品が足りない場合も、共通側にゲーム固有の分岐を足さない。
- スキーマはデータの形、ビューはレイアウトを表す。編集と表示は同じデータを使う。ビュー定義から任意の HTML・JavaScript は実行しない。
- `sheet-kit/` は別ホストへフォルダ単位で移せるように保つ。ホスト固有の保存 API・認証・ブラウザ API を描画部品に持ち込まない。保存先は `SheetRepository` の実装で差し替える。画像は `AssetRepository` の型のみで未実装。
- 保存形式は `{ systemId, blueprintVersion, data }`。互換性を壊す定義変更では版と既存の JSON／IndexedDB データの扱いを明示する。不正な読み込みで現在のシートを上書きしない。
- ローカル版と Pages デモはシートをサーバーへ送信しない。認証・Web API・サーバー保存は別ホストの責務。明示された依頼がなければデプロイや push は行わない。

## 確認方法

ルートで Node.js 22 と npm を使う。Windows PowerShell で必要なら `npm.cmd` に置き換える。

```sh
npm ci
npm run dev
npm test
npm run build
```

- テストは `apps/local/src/blueprint.test.ts` と `apps/local/src/sheetFile.test.ts`。定義を追加する場合は必要に応じて読み込みテストも更新する。
- UI や保存を変えたら、サンプルで「編集 → 表示」「ブラウザ保存 → ページ再読み込み」「JSON 書き出し → 読み込み」を該当する範囲で確認する。
- GitHub Pages 用は `.github/workflows/pages.yml`。手動実行のみで、`VITE_BASE_PATH=/GeneralTRPGSheets/` を指定してビルドする。手順は README を参照。
