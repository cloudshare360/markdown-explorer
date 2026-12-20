const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('assert');

Given('a workspace root is prepared', async function () { await this.prepareRoot(); });

Given('the server is running', async function () { await this.startServer(); });

When('I send a {word} request to {string}', async function (method, pathAndQuery) {
  this.response = await fetch(this.url(pathAndQuery), { method });
  await this.readBody();
});

When('I send a PUT request to {string} with text body {string}', async function (pathAndQuery, body) {
  this.response = await fetch(this.url(pathAndQuery), {
    method: 'PUT',
    headers: { 'Content-Type': 'text/plain' },
    body
  });
  await this.readBody();
});

When('I send a PUT request to {string} with JSON body:', async function (pathAndQuery, body) {
  this.response = await fetch(this.url(pathAndQuery), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body
  });
  await this.readBody();
});

Then('the response status is {int}', function (code) {
  assert.strictEqual(this.response.status, code);
});

Then('the JSON response field {string} is {string}', function (field, expected) {
  assert.strictEqual(this.json[field], expected);
});

Then('the JSON response field {string} is {int}', function (field, expected) {
  assert.strictEqual(this.json[field], expected);
});

Then('the JSON response field {string} is null', function (field) {
  assert.strictEqual(this.json[field], null);
});

Then('the JSON response field {string} is true', function (field) {
  assert.strictEqual(this.json[field], true);
});

Then('the JSON response field {string} is false', function (field) {
  assert.strictEqual(this.json[field], false);
});

Then('the JSON response field {string} is the workspace root', function (field) {
  assert.strictEqual(this.json[field], this.root);
});

Then('the JSON response field {string} is greater than field {string}', function (a, b) {
  assert.ok(this.json[a] > this.json[b], `${a}=${this.json[a]} not greater than ${b}=${this.json[b]}`);
});

Then('the JSON response field {string} has length {int}', function (field, n) {
  assert.strictEqual(this.json[field].length, n);
});

Then('the JSON response field {string} starts with {string}', function (field, prefix) {
  assert.ok(String(this.json[field]).startsWith(prefix), JSON.stringify(this.json[field]));
});

Then('the JSON response array {string} has length {int}', function (field, n) {
  assert.strictEqual(this.json[field].length, n);
});

Then('the JSON response array {string} contains {string}', function (field, item) {
  const arr = this.json[field];
  const ok = arr.some(x => x === item || (x && (x.name === item || x.path === item)));
  assert.ok(ok, `${JSON.stringify(arr)} missing ${item}`);
});

Then('the JSON response child {string} has type {string} and lazy {word}', function (name, type, lazy) {
  const child = this.json.children.find(c => c.name === name);
  assert.ok(child, 'missing child ' + name);
  assert.strictEqual(child.type, type);
  assert.strictEqual(Boolean(child.lazy), lazy === 'true');
});

Then('the JSON response child {string} has path {string}', function (name, expectedPath) {
  const child = this.json.children.find(c => c.name === name);
  assert.ok(child, 'missing child ' + name);
  assert.strictEqual(child.path, expectedPath);
});

Then('the response content type is {string}', function (expected) {
  assert.strictEqual(this.response.headers.get('content-type'), expected);
});

Then('the response bytes at offset {int} equal {string}', function (offset, expected) {
  const got = this.rawBody.subarray(offset, offset + Buffer.byteLength(expected)).toString('latin1');
  assert.strictEqual(got, expected);
});

Then('the response text contains {string}', function (text) {
  assert.ok(this.rawBody.toString('utf8').includes(text));
});
