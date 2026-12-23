/** Unit tests for the pure modules (parsing, matching, arithmetic). UI is covered by Playwright. */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testRegex: '.*\\.spec\\.ts$',
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        // Types are checked by `npm run type-check`; here only the emit matters.
        diagnostics: false,
        tsconfig: { module: 'CommonJS', moduleResolution: 'node', target: 'ES2020', esModuleInterop: true, isolatedModules: true, jsx: 'react-jsx' },
      },
    ],
  },
};
