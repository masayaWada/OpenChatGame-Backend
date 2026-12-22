// SQL インジェクションの回帰テスト（DB なしで動く）。
// DB の接続を偽物に差し替え、すべての API に攻撃用の文字列を入れて呼び、
// その文字列が SQL の文に入らず、プレースホルダー（?）の値として渡されることを確かめる。
// 実行: npm test
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const http = require("http");
const Module = require("module");

const root = path.join(__dirname, "..");
const configPath = path.join(root, "public/conf/config.json");
const ADMIN_PASSWORD = "test-admin-password";

// public/conf/config.json（リポジトリにない）の代わり
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  if (parent && path.resolve(path.dirname(parent.filename), request) === configPath) return configPath;
  return origResolve.call(this, request, parent, ...rest);
};
require.cache[configPath] = { id: configPath, filename: configPath, loaded: true, exports: { adminPassword: ADMIN_PASSWORD, database_info: {} } };

// 偽の DB。実行された SQL と値を記録し、どの確認も「一致した」として先へ進める
const calls = [];
function fakeRows(sql) {
  if (/COUNT\(\*\)/.test(sql)) return [{ hit_key: 1, hit_rec: 1 }];
  if (/FROM phase_view/.test(sql)) return [{ day: 1, status: "昼", selected_name: "x" }];
  if (/SELECT password FROM members/.test(sql)) return [{ password: null }];
  if (/^SELECT/i.test(sql)) return [{ id: 1, job_id: 1, name: "x", secret_key: "k", number_people: 0 }];
  return { affectedRows: 1 };
}
const pool = {
  getConnection: async () => ({
    query: async (sql, params) => { calls.push({ sql, params: params || [] }); return fakeRows(sql); },
    release: async () => {},
  }),
};
for (const db of ["routes/wereWolf/database_wereWolf.js", "routes/countGame/database_countGame.js"]) {
  const p = path.join(root, db);
  require.cache[p] = { id: p, filename: p, loaded: true, exports: pool };
}

const app = require(path.join(root, "app.js"));

const ATTACK = "1' OR '1'='1";
const enc = encodeURIComponent(ATTACK);
// 利用者の入力が入る API（:param に攻撃用の文字列を入れる）
const routes = [
  "/wereWolf/talks/get/:apiKey", "/wereWolf/talks/get/:id/:password", "/wereWolf/talks/insert/:content/:id/:password", "/wereWolf/talks/reset/:apiKey",
  "/wereWolf/infomations/reset/:apiKey",
  "/wereWolf/members/get/:apiKey", "/wereWolf/members/get/:id/:password", "/wereWolf/members/add/:name/:apiKey",
  "/wereWolf/members/delete/:id/:apiKey", "/wereWolf/members/update/:id/:jobId/:apiKey",
  "/wereWolf/jobs/get/:jobId", "/wereWolf/jobs/update/:jobId/:number/:apiKey",
  "/wereWolf/functions/allocate/:apiKey", "/wereWolf/functions/update/dead/1/1/:apiKey",
  "/wereWolf/phase/get/1/:id/:pass", "/wereWolf/phase/get/latest/:apiKey", "/wereWolf/phase/next/:apiKey", "/wereWolf/phase/reset/:apiKey",
  "/wereWolf/phase/update/kill/:tarId/:id/:pass", "/wereWolf/phase/update/fortune/:tarId/:id/:pass", "/wereWolf/phase/update/protect/:tarId/:id/:pass",
  "/wereWolf/phase/update/shot/:tarId/:id/:pass", "/wereWolf/phase/update/dark_protect/:tarId/:id/:pass",
  "/wereWolf/phase/update/execution/:tarId/:apiKey", "/wereWolf/phase/update/fellow/:tarId/:apiKey",
  "/countGame/members/add/:name", "/countGame/members/delete/:id",
];

let server, base;
test.before(async () => {
  server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

for (const r of routes) {
  test(`SQL に入力が埋め込まれない: ${r}`, async () => {
    calls.length = 0;
    const res = await fetch(base + r.replace(/:[A-Za-z]+/g, enc));
    assert.ok(res.status < 500, `HTTP ${res.status}`);
    assert.ok(calls.length > 0, "SQL が実行されていない");
    for (const c of calls) assert.ok(!c.sql.includes("OR '1'='1"), `SQL に入力が入っている: ${c.sql}`);
    assert.ok(calls.some((c) => c.params.some((v) => String(v).includes(ATTACK))), "入力が値として渡されていない");
  });
}

test("管理者ログイン: 以前の固定のパスワードは通らない", async () => {
  const body = await (await fetch(`${base}/wereWolf/login/admin/REDACTED`)).text();
  assert.match(body, /Failure/);
});
test("管理者ログイン: 設定の adminPassword なら通る", async () => {
  const body = await (await fetch(`${base}/wereWolf/login/admin/${ADMIN_PASSWORD}`)).text();
  assert.match(body, /Success/);
});
