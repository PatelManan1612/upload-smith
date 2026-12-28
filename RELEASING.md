# Releasing upload-smith

## Patch release 2.1.1

The package version and lockfile are already set to 2.1.1. Review the changes and the 2.1.1 entry in `Changelog.md` before releasing.

## Verify locally

Run from the repository root.

```bash
npm ci
npm run build
npx tsc -p tsconfig.esm.json --noEmit
npx tsc -p tsconfig.cjs.json --noEmit
node -e "console.log(typeof require('upload-smith').createUploader)"
node --input-type=module -e "import { createUploader } from 'upload-smith'; console.log(typeof createUploader)"
npm pack --dry-run
```

Confirm the package listing includes the ESM and CommonJS builds, type declarations, `Readme.md`, `Changelog.md` and `LICENSE`.

Verify the website separately.

```bash
cd website
npm ci
npm run lint
npx tsc --noEmit
npm run build
cd ..
```

## Review and commit

Review `git status` and `git diff`. Commit website changes separately from the library, release metadata and documentation. Include new files when staging the website.

Suggested website commit message

```text
feat(website): add integrated playground and refine glass UI
```

Suggested package commit message

```text
fix: release 2.1.1 upload and TypeScript declaration fixes
```

## Publish

Check the current registry version and your npm identity. If 2.1.1 already exists, choose a new version and update the changelog before proceeding.

```bash
npm view upload-smith version
npm view upload-smith@2.1.1 version
npm whoami
npm publish --dry-run
```

After reviewing the dry run, publish from the repository root with an authorized npm account.

```bash
npm publish
npm view upload-smith@2.1.1 version
```

After confirming the published version, tag the release commit and push the tag alongside the commits.

```bash
git tag -a v2.1.1 -m "Release 2.1.1"
git push
git push origin v2.1.1
```
