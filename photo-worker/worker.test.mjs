// 실행: node --test photo-worker/worker.test.mjs  (외부 접속 없음 — fetch를 가짜로 바꿔 시험)
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.js';

const ORIGIN = 'https://buyestkorea-code.github.io';

function mockFetch(serper) {
  globalThis.fetch = async (url) => {
    if (String(url).includes('google.serper.dev')) return serper();
    return new Response('', { status: 404 }); // 1차 사이트는 모두 못 찾음
  };
}
const call = (path, env = { SERPER_KEY: 'x' }, headers = {}) =>
  worker.fetch(new Request('https://w.test' + path, { headers: { Origin: ORIGIN, ...headers } }), env);
const creditError = () => new Response(JSON.stringify({ message: 'Not enough credits', statusCode: 400 }), { status: 400 });

test('크레딧이 없으면 한글 사유와 serperDown을 돌려준다', async () => {
  mockFetch(creditError);
  const d = await (await call('/find?code=ABC12345&stage=2')).json();
  assert.equal(d.status, 'error');
  assert.equal(d.serperDown, true);
  assert.match(d.reason, /크레딧 부족/);
  assert.match(d.reason, /Serper/); // 예전 화면도 이 단어로 알아본다
});

test('다른 거절은 Serper가 보낸 사유를 함께 보여 준다', async () => {
  mockFetch(() => new Response(JSON.stringify({ message: 'Query pattern not allowed' }), { status: 400 }));
  const d = await (await call('/find?code=ABC12345&stage=2')).json();
  assert.equal(d.reason, 'Serper 400: Query pattern not allowed');
});

test('stage=1은 Serper를 부르지 않는다', async () => {
  let called = 0;
  mockFetch(() => { called++; return creditError(); });
  const d = await (await call('/find?code=ABC12345&stage=1')).json();
  assert.equal(d.status, 'none');
  assert.equal(called, 0);
});

test('ACCESS_KEY를 설정하지 않으면 코드 없이도 된다', async () => {
  mockFetch(creditError);
  assert.equal((await call('/find?code=ABC12345&stage=1')).status, 200);
});

test('ACCESS_KEY를 설정하면 코드가 맞아야 /find를 쓸 수 있다', async () => {
  let outside = 0;
  globalThis.fetch = async () => { outside++; return new Response('', { status: 404 }); };
  const env = { SERPER_KEY: 'x', ACCESS_KEY: 'secret-code' };
  assert.equal((await call('/find?code=ABC12345&stage=1', env)).status, 401);
  assert.equal((await call('/find?code=ABC12345&stage=1', env, { 'X-Access-Key': 'wrong' })).status, 401);
  assert.equal(outside, 0);
  assert.equal((await call('/find?code=ABC12345&stage=1', env, { 'X-Access-Key': 'secret-code' })).status, 200);
});

test('화면이 접속 코드 헤더를 보낼 수 있게 CORS가 허용한다', async () => {
  const r = await worker.fetch(new Request('https://w.test/find', { method: 'OPTIONS', headers: { Origin: ORIGIN } }), {});
  assert.match(r.headers.get('Access-Control-Allow-Headers'), /X-Access-Key/);
});
