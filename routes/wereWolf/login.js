var express = require("express");
var router = express.Router();
var database = require("./database_wereWolf");
const crypto = require("crypto");
const config = require("./../../public/conf/config.json");

// 管理者のパスワードは public/conf/config.json の adminPassword に書く（リポジトリには入れない）。
// 未設定なら管理者ログインはできない
function isAdminPassword(password) {
  const expected = config.adminPassword;
  if (typeof expected !== "string" || expected.length === 0) return false;
  const a = crypto.createHash("sha256").update(String(password)).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

// ログイン - 管理者ログイン
router.get("/admin/:password", function (req, res, next) {
  res.header("Content-Type", "application/json; charset=utf-8");
  const password = req.params.password;

  if (isAdminPassword(password)) {
    const sql = "SELECT secret_key FROM secret_keys WHERE id = 1";
    (async () => {
      const conn = await database.getConnection();
      const Rows = await conn.query(sql);
      await conn.release();
      res.send(`{"state":"Success","secretKey":"${Rows[0].secret_key}"}`);
    })().catch(next);
  } else {
    res.send(`{"state":"Failure"}`);
  }
});

module.exports = router;
