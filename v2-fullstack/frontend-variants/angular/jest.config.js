module.exports = {
  preset: 'jest-preset-angular',
  setupFilesAfterEnv: ['jest-preset-angular/setup-jest', '<rootDir>/src/test-setup.ts'],
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/src/**/*.spec.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/dist/', '/test/e2e/', '/src/test.ts'],
  transformIgnorePatterns: ['node_modules/(?!(.+\\.ts))'],
  preserveSymlinks: true,
  globals: {
    'ts-jest': {
      tsConfig: '<rootDir>/tsconfig.spec.json',
      stringifyContentPathRegex: '\\.(html|svg)$'
    }
  }
};
