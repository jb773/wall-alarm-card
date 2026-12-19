# Publish Wall Alarm Card

Start here after extracting the ZIP. Run commands from the folder containing `hacs.json`. The single file `dist/wall-alarm-card.js` is both the editable source and the download. There is no build step. Only maintainers need development tools.

## 1. Review and test

The package proposes **v1.0.0**, the **MIT** license, the public repository name **wall-alarm-card** and a personal GitHub login as copyright holder. Review the license, actions and files before pushing. If you want a different owner or license use the manual route. Keep private files out of this folder.

Open `docs/demo.html` with a browser. Use fake codes. Try the code-required switch, text and numeric entry, all arm buttons, reduced width, dark mode and the visual editor.

On Windows, install any missing tools in PowerShell. Skip installed tools. Reopen the terminal after installation.

```powershell
winget install --id Git.Git -e
winget install --id GitHub.cli -e
winget install --id OpenJS.NodeJS.LTS -e
```

On macOS or Linux use the same commands below with Git, GitHub CLI and Node.js 22 or newer installed. In Bash use `owner=$(gh api user --jq .login)` for the owner assignment.

```powershell
git --version
node --version
gh --version
gh auth login --hostname github.com --git-protocol https --web
gh auth setup-git
git var GIT_AUTHOR_IDENT
npm ci --ignore-scripts
npx playwright install chromium
npm test
```

If Windows blocks npm.ps1, use `npm.cmd` and `npx.cmd`. If Git has no identity, set `git config --global user.name "Your name"` and `git config --global user.email "Your GitHub verified or noreply email"` if you want these defaults for all repositories. Check the public commit identity. If GitHub rejects workflow uploads check the token's workflow permission with `gh auth status`. For OAuth credentials use `gh auth refresh -h github.com -s workflow` if needed.

**Live smoke test before publication** — use a non-monitored test panel or a safe test environment. Keep a working alternate disarm control available.

1. Follow README manual installation using the local dist file. Remove older copies of the resource. Verify the version in the console.
2. Add through the picker. Select a test entity, change mode visibility, size and color. Save, reload and reopen the editor. Check a Sections layout with automatic rows and a narrow phone view.
3. Confirm a direct arm action, code prompt if required, actual state change and disarm. Test a script override separately. Check invalid entry only on a simulator without lockout or dispatch.
4. Check panel unavailable, idle clear, tablet sleep and reconnect. Verify a stalled service does not leave keys disabled. Verify no PIN is in saved dashboard YAML.
5. If switching to HACS later, remove the manual resource before downloading. Avoid loading two versions at once.

## 2. Create a new public repository

Use a clean extraction outside other Git projects. The personal account must have no existing repository with this name. The dry run checks arguments and package structure locally. It does not check account availability or permissions.

```powershell
$owner = gh api user --jq .login
node scripts/github.mjs create $owner --dry-run
node scripts/github.mjs create $owner --publish
```

The publish command checks the owner in README and LICENSE, initializes main, commits the project, creates a public repository, adds description and topics, and pushes. It never force-pushes. Inspect the **Actions → Validate** run. Both the browser and HACS jobs should pass. If Actions were disabled, enable them and run Validate manually on main. Check the repository's default branch is main.

## 3. Publish the release

Once validation passes for the current main commit, run the following in the same directory.

```powershell
$owner = gh api user --jq .login
node scripts/github.mjs release $owner --dry-run
node scripts/github.mjs release $owner --publish
```

The release command checks main, origin, clean files, remote commit, unused tag, successful Validate run and exact asset bytes. GitHub creates the version tag at the checked commit and publishes a full release with notes and **wall-alarm-card.js**. It does not attach this maintainer ZIP. Ensure your repository permits tag creation.

Open Releases and verify the JS asset. Check the new Validate run following publication. Add the repository as a Dashboard custom repository on a second test installation. Verify download, resource registration, editor, save and reload. Share the repository URL or the README Open in HACS link.

## Manual publishing and recovery

For an existing repository, work on a fresh clone, copy these files including `.github`, review differences and merge normally. Preserve existing work. For a new repository, create an empty public GitHub repo called `wall-alarm-card` without a generated README or license. Set the description and add topics `home-assistant`, `hacs` and `lovelace`. If publishing under another account, update the README links and review the license attribution. For a fresh local folder only, run the following after editing the URL.

```powershell
git init -b main
git add .github .gitignore .gitattributes dist docs scripts tests README.md LICENSE CHANGELOG.md RELEASE.md hacs.json package.json package-lock.json
git diff --cached --stat
git commit -m "Release Wall Alarm Card v1.0.0"
git remote add origin https://github.com/jb773/wall-alarm-card.git
git push -u origin main
```

If automated creation stopped halfway, inspect `git status`, `git remote -v` and GitHub first. Resume only missing steps, including topics. Do not rerun initialization over an existing repository. If main is protected, use your usual pull request process. If publishing stopped during upload, inspect drafts and tags first. A draft can be finished in GitHub after checking its commit and asset.

For a manual release, wait for Validate. Open **Releases → Draft a new release**, select main, create tag `v1.0.0`, copy the corresponding changelog entry, upload `dist/wall-alarm-card.js` unchanged, and publish as a stable release. Verify the published asset and run the HACS installation test above.

## Subsequent versions and rollback

1. Update `dist/wall-alarm-card.js` and its `CARD_VERSION`. Run e.g. `npm version 1.0.1 --no-git-tag-version` to update the package and lockfile. Update the manual resource example in README.
2. Insert `## 1.0.1` and notes above older entries in CHANGELOG. Use LF endings. Run `npm test` and smoke test.
3. Review, commit and push to main. After Validate succeeds, repeat step 3 above. The version comes from package.json.
4. For a regression, select a prior working version in HACS when available or restore a saved manual JS file, update its URL version and reload. Publish the correction as a new patch. Avoid reusing tags.

## Optional default listing

A public release works through **Custom repositories**. For inclusion in the main catalog, verify the [current HACS submission checklist](https://www.hacs.xyz/docs/publish/include/), including a clean HACS Action run and subsequent release. As owner or major contributor, fork [hacs/default](https://github.com/hacs/default) to a personal account, branch from master, add your owner/repository alphabetically to `plugin`, and complete the PR template with maintainer edits enabled. Review and acceptance are separate.

References — [HACS plugin layout](https://www.hacs.xyz/docs/publish/plugin/), [manifest and versions](https://www.hacs.xyz/docs/publish/start/), [HACS Action](https://www.hacs.xyz/docs/publish/action/), [Home Assistant custom cards](https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card/).
