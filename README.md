# caniskip

**npm now blocks install scripts and asks you which ones to allow. This is the list that tells you.**

[![caniskip: 186 of npm's 20,000 most downloaded packages run a script when you install them, and most can be skipped](site/preview.png)](https://geevarghesekthomas84-sys.github.io/caniskip/)

You run `npm install` and see this:

```
npm warn install-scripts 3 packages had install scripts blocked because they are not covered by allowScripts:
npm warn install-scripts   core-js@3.52.0 (postinstall: node -e "try{require('./postinstall')}catch(e){}")
npm warn install-scripts   esbuild@0.28.2 (postinstall: node install.js)
npm warn install-scripts   sqlite3@6.0.1 (install: prebuild-install -r napi || node-gyp rebuild)
```

Which of these do you need? Approving all of them brings back the risk that npm 12 removed. Denying all of them breaks sqlite3. The answer here is: allow sqlite3, skip the other two.

**[Look up a package or check your lockfile on the website](https://geevarghesekthomas84-sys.github.io/caniskip/)**

## The index

<!-- index:start -->
**31 December 2026:** 186 of the 20,000 most downloaded npm packages run a script on install. 113 you can skip, 41 you should allow, 24 depend on your setup, 8 are not settled yet.

| Package | Verdict | What the script does | If you skip it |
| :-- | :-- | :-- | :-- |
| [esbuild](https://geevarghesekthomas84-sys.github.io/caniskip/p/esbuild/) | Skip | Swaps the small JavaScript launcher for the real binary, so the command starts a little faster. | Works through the launcher, using the binary from the optional dependency. |
| [pnpm](https://geevarghesekthomas84-sys.github.io/caniskip/p/pnpm/) | Skip | Links the pnpm binary into place ahead of time. | Works. The binary comes from the optional dependency. |
| [core-js](https://geevarghesekthomas84-sys.github.io/caniskip/p/core-js/) | Skip | Prints a thank-you or funding message. | Nothing changes. |
| [@swc/core](https://geevarghesekthomas84-sys.github.io/caniskip/p/swc-core/) | Skip | Checks that the compiled file for your platform is there, and falls back to WebAssembly if it is not. | Works from the optional dependency. |
| [fsevents](https://geevarghesekthomas84-sys.github.io/caniskip/p/fsevents/) | Skip | Compiles the macOS file watcher. A compiled copy is already in the package. | Works from that copy on macOS. It is not used on other systems. |
| [@parcel/watcher](https://geevarghesekthomas84-sys.github.io/caniskip/p/parcel-watcher/) | Skip | Does nothing unless you asked npm to build from source. | Works from the optional dependency. |
| [msgpackr-extract](https://geevarghesekthomas84-sys.github.io/caniskip/p/msgpackr-extract/) | Skip | Checks that the compiled file for your platform arrived as an optional dependency. | Works from the optional dependency. Allow it only if you install with optional dependencies turned off. |
| [workerd](https://geevarghesekthomas84-sys.github.io/caniskip/p/workerd/) | Skip | Swaps the small JavaScript launcher for the real binary, so the command starts a little faster. | Works through the launcher, using the binary from the optional dependency. |
| [@firebase/util](https://geevarghesekthomas84-sys.github.io/caniskip/p/firebase-util/) | Skip | Writes your Firebase web config into the package, if FIREBASE_WEBAPP_CONFIG is set. | Works. Allow it only if you use that variable, as Firebase App Hosting does. |
| [core-js-pure](https://geevarghesekthomas84-sys.github.io/caniskip/p/core-js-pure/) | Skip | Prints a thank-you or funding message. | Nothing changes. |
| [@prisma/engines](https://geevarghesekthomas84-sys.github.io/caniskip/p/prisma-engines/) | Depends | Downloads the Prisma schema engine. | The first Prisma command downloads it. Allow it for offline or locked-down builds. |
| [es5-ext](https://geevarghesekthomas84-sys.github.io/caniskip/p/es5-ext/) | Skip | Prints an anti-war message, only in Russian time zones. | Nothing changes. |
| [@anthropic-ai/claude-code](https://geevarghesekthomas84-sys.github.io/caniskip/p/anthropic-ai-claude-code/) | **Allow** | Moves the real binary into place of a placeholder. | The command stops and tells you the install script did not run. |
| [@scarf/scarf](https://geevarghesekthomas84-sys.github.io/caniskip/p/scarf-scarf/) | Skip | Sends install statistics to scarf.sh. | Nothing changes, and the report is not sent. |
| [puppeteer](https://geevarghesekthomas84-sys.github.io/caniskip/p/puppeteer/) | Depends | Downloads Chrome. | You get no browser. Skip it if you use your own Chrome or run "npx puppeteer browsers install". |
| [ssh2](https://geevarghesekthomas84-sys.github.io/caniskip/p/ssh2/) | Skip | Compiles an optional crypto add-on. | Works with Node's own crypto. Some transfers may be slower. |
| [cpu-features](https://geevarghesekthomas84-sys.github.io/caniskip/p/cpu-features/) | Depends | Compiles a CPU detection add-on. | Does not load by itself. If it is only here because of ssh2, skip it: ssh2 works without it. |
| [nx](https://geevarghesekthomas84-sys.github.io/caniskip/p/nx/) | Skip | Warms up the Nx cache and cloud client for the workspace. | Works. The first command does that work itself. |
| [yarn](https://geevarghesekthomas84-sys.github.io/caniskip/p/yarn/) | Skip | Cleans up an older global Yarn before a global install. | Works. |
| [aws-sdk](https://geevarghesekthomas84-sys.github.io/caniskip/p/aws-sdk/) | Skip | Prints a deprecation or setup notice. | Nothing changes. |
| [@pnpm/exe](https://geevarghesekthomas84-sys.github.io/caniskip/p/pnpm-exe/) | Skip | Links the pnpm binary into place ahead of time. | Works. The binary comes from the optional dependency. |
| [vue-demi](https://geevarghesekthomas84-sys.github.io/caniskip/p/vue-demi/) | Depends | Points the package at Vue 2 or Vue 3, whichever you have. | Works with Vue 3. On Vue 2, allow it. |
| [canvas](https://geevarghesekthomas84-sys.github.io/caniskip/p/canvas/) | **Allow** | Downloads a prebuilt file, or compiles one. | Does not load: the compiled file is missing. |
| [cypress](https://geevarghesekthomas84-sys.github.io/caniskip/p/cypress/) | **Allow** | Downloads the binary. | No Cypress app. "npx cypress install" also fetches it. |
| [union](https://geevarghesekthomas84-sys.github.io/caniskip/p/union/) | Not settled | Runs an old tool that edits your lockfile. | Not tested yet. It fetches a separate package with npx, so read it before you allow it. |
| [bufferutil](https://geevarghesekthomas84-sys.github.io/caniskip/p/bufferutil/) | Skip | Checks that the compiled file already inside the package loads. Compiles from source only if it does not. | Works from the compiled file in the package. On a platform with no prebuilt file, allow it. |
| [utf-8-validate](https://geevarghesekthomas84-sys.github.io/caniskip/p/utf-8-validate/) | Skip | Checks that the compiled file already inside the package loads. Compiles from source only if it does not. | Works from the compiled file in the package. On a platform with no prebuilt file, allow it. |
| [lmdb](https://geevarghesekthomas84-sys.github.io/caniskip/p/lmdb/) | Skip | Checks that the compiled file for your platform arrived as an optional dependency. | Works from the optional dependency. Allow it only if you install with optional dependencies turned off. |
| [bcrypt](https://geevarghesekthomas84-sys.github.io/caniskip/p/bcrypt/) | Skip | Checks that the compiled file already inside the package loads. Compiles from source only if it does not. | Works from the compiled file in the package. On a platform with no prebuilt file, allow it. |
| [onnxruntime-node](https://geevarghesekthomas84-sys.github.io/caniskip/p/onnxruntime-node/) | Depends | Downloads GPU libraries on Linux when installed globally or when you ask for them. | CPU use works. Allow it if you need CUDA on Linux. |
| [node-pty](https://geevarghesekthomas84-sys.github.io/caniskip/p/node-pty/) | Depends | Uses prebuilt files on macOS and Windows. Compiles on Linux. | Works on macOS and Windows. On Linux it does not load. |
| [tree-sitter-bash](https://geevarghesekthomas84-sys.github.io/caniskip/p/tree-sitter-bash/) | Skip | Checks that the compiled file already inside the package loads. Compiles from source only if it does not. | Works from the compiled file in the package. On a platform with no prebuilt file, allow it. |
| [@apollo/protobufjs](https://geevarghesekthomas84-sys.github.io/caniskip/p/apollo-protobufjs/) | Skip | Copies the protobufjs command-line folder and checks version ranges. | The library works. |
| [lefthook](https://geevarghesekthomas84-sys.github.io/caniskip/p/lefthook/) | Depends | Installs the Git hooks for your repository. | The command works, but your hooks are not set up. Run "npx lefthook install" once, or allow it. |
| [koffi](https://geevarghesekthomas84-sys.github.io/caniskip/p/koffi/) | Skip | Looks for the prebuilt library and compiles it only if missing. | Works from the optional dependency. |
| [dtrace-provider](https://geevarghesekthomas84-sys.github.io/caniskip/p/dtrace-provider/) | Skip | Tries to compile DTrace support. | Falls back to a stub that does nothing. |
| [unix-dgram](https://geevarghesekthomas84-sys.github.io/caniskip/p/unix-dgram/) | **Allow** | Compiles the add-on on your machine. | Does not load: the compiled file is missing. |
| [re2](https://geevarghesekthomas84-sys.github.io/caniskip/p/re2/) | **Allow** | Downloads a prebuilt file, or compiles one. | Does not load: the compiled file is missing. |
| [tree-sitter](https://geevarghesekthomas84-sys.github.io/caniskip/p/tree-sitter/) | Skip | Checks that the compiled file already inside the package loads. Compiles from source only if it does not. | Works from the compiled file in the package. On a platform with no prebuilt file, allow it. |
| [bun](https://geevarghesekthomas84-sys.github.io/caniskip/p/bun/) | **Allow** | Moves the real binary into place of a placeholder. | The command stops and tells you the install script did not run. |

[See all 186 packages](https://geevarghesekthomas84-sys.github.io/caniskip/#list)
<!-- index:end -->

"Skip" means the package works without its script. "Allow" means it breaks without it. It does not mean the script is safe forever, so it counts for the exact version we read and for no other.

## Check your project

Drop your lockfile on the [website](https://geevarghesekthomas84-sys.github.io/caniskip/). It is read in your browser and never uploaded. Or use the command line, which has no dependencies and works offline:

```sh
git clone https://github.com/geevarghesekthomas84-sys/caniskip
node caniskip/bin/caniskip.mjs path/to/your/project
```

You get each script with its verdict, and the config to paste for your package manager:

```json
{
  "allowScripts": {
    "sqlite3@6.0.1": true,
    "core-js": false,
    "esbuild": false
  }
}
```

| Lockfile | Config it writes |
| :-- | :-- |
| `package-lock.json` | `allowScripts` in package.json |
| `pnpm-lock.yaml` | `allowBuilds` in pnpm-workspace.yaml |
| `bun.lock` | `trustedDependencies` in package.json |
| `yarn.lock` | `dependenciesMeta` in package.json (Yarn 2 and later) |

An approval is only written for the exact version we read. Any other version of that package is marked "not reviewed" and left out. Packages marked "depends" are left out too, because that choice is yours. If your lockfile has a script that is not in the index, the tool says so and never hides it.

npm, pnpm and Yarn take the version in the approval. Bun takes only the name, so it would also run the script of a later version. Check again when you update.

Bun trusts a built-in list of packages by default. Setting `trustedDependencies` replaces that list.

## Old advice you can delete

Older guides tell you to approve these. Their current versions have no install script, so there is nothing to approve.

<!-- retired:start -->
| Package | Last version with a script | First version without |
| :-- | :-- | :-- |
| @angular/cli | 13.3.11 | 14.0.0 |
| @biomejs/biome | 1.9.4 | 2.0.0 |
| @datadog/native-metrics | 3.1.2 | 4.0.0 |
| @datadog/pprof | 5.16.0 | 5.17.0 |
| @fortawesome/fontawesome-free | 6.5.2 | 6.6.0 |
| @nestjs/core | 11.1.24 | 11.1.25 |
| @prisma/client | 6.19.3 | 7.0.0 |
| @sentry/cli | 3.8.4 | 4.0.0 |
| @sentry/profiling-node | 8.55.2 | 9.0.0 |
| @sveltejs/kit | 2.15.3 | 2.16.0 |
| @tailwindcss/oxide | 4.1.14 | 4.1.15 |
| better-sqlite3 | 13.0.1 | 13.0.2 |
| dd-trace | 5.106.0 | 5.107.0 |
| electron | 41.10.7 | 42.0.0 |
| farmhash | 4.0.2 | 5.0.0 |
| husky | 5.1.1 | 5.1.2 |
| msw | 2.15.0 | 3.0.0 |
| nodemon | 2.0.19 | 2.0.20 |
| playwright | 1.37.1 | 1.38.0 |
| prisma | 7.10.1 | 8.0.1 |
| protobufjs | 8.5.0 | 8.6.0 |
| sharp | 0.34.5 | 0.35.0 |
| skia-canvas | 3.0.8 | 4.0.0 |
| snappy | 6.3.5 | 7.0.0 |
| sodium-native | 4.2.0 | 4.2.1 |
| styled-components | 5.3.6 | 5.3.7 |
| supabase | 2.98.2 | 2.99.0 |
| turbo | 1.10.12 | 1.10.13 |
| unrs-resolver | 1.12.2 | 1.13.0 |
| usb | 2.19.2 | 3.0.0 |
<!-- retired:end -->

## How a verdict is made

1. **Scan.** Every day, a job asks the npm registry for the current version of the 20,000 most downloaded packages and finds the ones with a `preinstall`, `install` or `postinstall` script.
2. **Read.** Someone reads the command and every local file it loads. The review is tied to a fingerprint of that code. If a release changes the code, the index says so until it is read again.
3. **Test.** A small file in [`probes/`](probes) installs the package with scripts off and does something real with it, such as compiling a file or opening a database. New versions are tested again every day. If a test disagrees with the written verdict, the verdict is withdrawn until someone looks.

Each page on the website says whether a verdict was tested or only read, on which version, and on which day.

### What it does not tell you

- It is not a malware scanner. It looks at whether a script is needed, not whether it is hostile.
- The tests run on Linux x64 with one version of Node.js. macOS, Windows and Alpine can differ, most of all for native add-ons.
- A verdict is about the current version. Older versions may behave differently.
- The first reviews were drafted with AI help, from the scripts themselves. The tests are there so you do not have to take anyone's word for it.

## Use the data

- [`packages.json`](https://geevarghesekthomas84-sys.github.io/caniskip/data/packages.json): every package, script, verdict and test result
- [`changes.xml`](https://geevarghesekthomas84-sys.github.io/caniskip/changes.xml): a feed of popular packages that add, drop or edit an install script. A script that appears out of nowhere is worth a look.

## Help out

The most useful thing you can add is a test for a package that has only been read, or a correction from macOS or Windows. Both are usually under ten lines. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Code and data are [MIT](LICENSE). Download counts come from [download-counts](https://www.npmjs.com/package/download-counts) (MIT). The website uses [Lucide](https://lucide.dev) icons (ISC), the GitHub mark from [Simple Icons](https://simpleicons.org) (CC0), and the Archivo and Commit Mono fonts (OFL). Not affiliated with npm or GitHub.
