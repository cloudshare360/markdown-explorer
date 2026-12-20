const { Before, After } = require('@cucumber/cucumber');

Before(function () {
  this.response = null;
  this.rawBody = null;
  this.json = null;
});

After(async function () {
  await this.teardown();
});
