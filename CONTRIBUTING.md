# シートの追加に参加する

[シートの追加フォーム](https://github.com/Marimoiro/GeneralTRPGSheets/issues/new?template=01-system-request.yml) は、初期状態で「リクエスト」が入力されています。

## シートを自分で作る

1. [作成宣言のフォーム](https://github.com/Marimoiro/GeneralTRPGSheets/issues/new?template=01-system-request.yml&addition-kind=%E4%BD%9C%E6%88%90%E5%AE%A3%E8%A8%80) で、作成するシステム名を共有します。
2. このリポジトリをフォークし、`sheet-kit/systems/adventurer/` を `sheet-kit/systems/<システムID>/` にコピーします。`system.json` の ID を固有の値に変え、スキーマと編集・閲覧ビューを追加します。[定義ファイルの説明](README.md#新しいシステムを書く)
3. リポジトリのルートで `npm ci` と `npm run dev` を実行し、表示された URL で新しいシートの編集・閲覧を確認します。計算がある場合は、ルールに沿った入力例でも確認します。自動テストは `npm test` で実行できます。
4. PR を開き、作成宣言の Issue、確認した操作やテスト、参照した公開資料があればそのリンクを記載します。

### AI 利用ガイドライン

- AI で定義やコードを作るときは、既存の `sheet-kit` の型、サンプル、共通部品を参照してください。
- 提出前に差分を読み、項目名・初期値・計算が対象の版のルールに合うか確認してください。編集と閲覧をブラウザーで試し、自動テストも実行してください。
- 非公開のルール資料や個人情報は AI に入力したり、公開 PR に添付したりしないでください。公開資料を参照するときは、必要なシート項目と計算を定義し、資料へのリンクを添えてください。
- AI を利用した場合は、用途と自分で確認した箇所を PR に記載してください。
