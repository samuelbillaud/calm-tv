export default {
  extends: ['@commitlint/config-conventional'],
  // Dependabot capitalizes "Bump" whenever a commit prefix is set, with no option to change it.
  ignores: [(message) => message.includes('Signed-off-by: dependabot[bot]')],
};
