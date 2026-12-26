# シートの追加に参加する

[シートの追加フォーム](https://github.com/Marimoiro/GeneralTRPGSheets/issues/new?template=01-system-request.yml) は、初期状態で「リクエスト」が入力されています。

## シートを自分で作る

1. [作成宣言のフォーム](https://github.com/Marimoiro/GeneralTRPGSheets/issues/new?template=01-system-request.yml&addition-kind=%E4%BD%9C%E6%88%90%E5%AE%A3%E8%A8%80) で、作成するシステム名を共有します。
2. このリポジトリをフォークし、`sheet-kit/systems/adventurer/` を `sheet-kit/systems/<システムID>/` にコピーします。`system.json` の ID を固有の値に変え、スキーマと編集・閲覧ビューを追加します。[定義ファイルの説明](README.md#新しいシステムを書く)
3. リポジトリのルートで `npm ci` と `npm run dev` を実行し、表示された URL で新しいシートの編集・閲覧を確認します。計算がある場合は、ルールに沿った入力例でも確認します。自動テストは `npm test` で実行できます。
4. PR を開き、作成宣言の Issue、確認した操作やテスト、参照した公開資料があればそのリンクを記載します。

### AI 利用ガイドライン

[Sheet Kit の README](sheet-kit/README.md) に、シートに入れる内容、資料の扱い、[AI 利用時の確認事項](sheet-kit/README.md#ai-利用ガイドライン)をまとめています。
