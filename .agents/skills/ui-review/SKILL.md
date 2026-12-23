---
name: ui-review
description: Review GeneralTRPGSheets UI for unnecessary content, readable dense character sheets, clear interactions, and consistency across screen sizes. Use when asked to check or refine a screen, component, or Storybook example.
---

# UIレビュー

1. 対象の画面と用途を確認する。シートは数値の閲覧・比較・入力、管理画面はシステム選択・一覧・検索を基準にする。変更依頼がある場合は範囲内で直す。
2. 同じ説明や見出しが重なっていないか確認する。操作名は「保存」「画像を追加」など、結果が分かる言葉にする。アイコンだけの操作にもアクセシブルネームを付ける。
3. シートでは関係する値をまとめ、関連グループやテーブルの行を区切る罫線を維持する。装飾で密度を下げず、余白やフォントサイズで見出しと値の優先度を伝える。
4. 狭い画面では2列から1列に切り替わる箇所を確認する。空欄、読み込み中、入力エラー、長い名前、モーダルを通して、操作が見つかりレイアウトが崩れないかを見る。
5. ライト・ダーク両方で、色に頼らず選択やエラーが判別できるかを確認する。キーボード操作とフォーカス表示も確認する。
6. 共通部品の変更はStorybookと代表的なシートで確かめる。一覧・ツールバーの変更はService側の該当画面を確認する。

レビュー結果は影響が大きい順に、画面、確認した状態、直し方を記す。

参考資料は確認済みのコミットに固定して記載する。レビューに外部サービスへの資料アップロードや外部のインストールコマンドは必要ない。

- [gwevans/skills の deslop-ui](https://github.com/gwevans/skills/blob/cf18a3126f4f20687a6a667b62dd0fbf161a2667/skills/deslop-ui/SKILL.md)
