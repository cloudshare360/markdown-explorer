module.exports = {
  default: {
    require: [
      'backend/test/features/support/**/*.js',
      'backend/test/features/steps/**/*.js'
    ],
    paths: ['backend/test/features/*.feature'],
    format: ['progress']
  }
};
