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
