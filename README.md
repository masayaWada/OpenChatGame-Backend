# OpenChatGame-Backend

オープンチャットのメンバーで遊ぶミニゲーム（人狼・順番決め）のバックエンド（API）です。
画面は [OpenChatGame-Frontend](https://github.com/masayaWada/OpenChatGame-Frontend) にあります。

## ゲーム

| ゲーム | パス | できること |
|---|---|---|
| 人狼 | `/wereWolf/...` | メンバーの登録、役職の配布、昼夜のフェーズの進行、襲撃・占い・護衛などの行動、処刑、チャット、お知らせ |
| 順番決め（countGame） | `/countGame/...` | メンバーの登録・削除と、順番のランダムな割り振り |

## 技術

Node.js + Express 4（express-generator のひな形）、DB は MariaDB（ゲームごとに別の DB）。
API はすべて GET で、操作は `.../:apiKey` や `.../:id/:password` のように URL で認証します。

## 動かし方

1. `public/conf/config.json` に DB の接続先を書く（`.gitignore` 済み）

   ```json
   {
     "adminPassword": "（管理者ログインのパスワード。長い乱数にする）",
     "database_info": {
       "WereWolfGame": { "host": "", "port": 3306, "user": "", "password": "", "database": "", "connectionLimit": 5 },
       "CountGame":    { "host": "", "port": 3306, "user": "", "password": "", "database": "", "connectionLimit": 5 }
     }
   }
   ```

2. 起動する（既定のポートは 3000。`PORT` で変えられます）

   ```bash
   npm install
   npm start
   ```

## テスト

```bash
npm test
```

DB なしで動きます。DB の接続を偽物に差し替えて全 API を呼び、URL から来た値が SQL の文に埋め込まれず、プレースホルダー（`?`）の値として渡されることと、管理者ログインを確かめます。

## 管理者のキーとパスワード（2026-12 に変更）

- 管理者ログイン（`/wereWolf/login/admin/:password`）のパスワードは、`config.json` の `adminPassword` に書きます。未設定なら管理者ログインはできません
- 管理用の API キーは DB の `secret_keys` 表の `secret_key` です。画面（OpenChatGame-Frontend）の `config.json` の `adminApiKey` にも同じ値を書きます
- 以前は管理者のパスワードがソースに、API キーが画面のソースに書かれていて、どちらも公開リポジトリの履歴に残っています。動かすときは、両方とも新しい値にしてください（例: `UPDATE secret_keys SET secret_key = '<新しい値>' WHERE id = 1;`。新しい値は `openssl rand -hex 24` などで作る）
