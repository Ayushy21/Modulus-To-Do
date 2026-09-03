/**
 * Unit-test configuration.
 *
 * Unit tests mock the Mongoose models entirely, so running `npm test` never
 * needs a live MongoDB instance. The end-to-end suite (test/jest-e2e.json)
 * spins up an in-memory MongoDB server instead.
 */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: { '^.+\\.(t|j)s$': 'ts-jest' },
  collectCoverageFrom: ['**/*.(t|j)s'],
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
};
