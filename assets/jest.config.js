// Yarn Classic must keep string-width@4, strip-ansi@6, and wrap-ansi@7 pinned
// in package.json; their ESM-only majors break Jest before test discovery.
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  roots: ['<rootDir>'],
  moduleDirectories: ['node_modules', 'js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/js/$1',
    '\\.scss$': 'identity-obj-proxy',
  },
  transform: {
    '^.+\\.(ts|tsx)$': 'ts-jest',
    '^.+\\.(js|jsx)$': 'babel-jest',
  },
};
