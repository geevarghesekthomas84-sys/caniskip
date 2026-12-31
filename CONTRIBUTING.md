# Contributing

You need Node.js 20.12 or later. There is nothing to install.

## Add a test

A test shows whether a package works when its install script is skipped. It lives in `probes/`, named after the package. In a scoped name, replace the slash with a plus: `@swc/core` becomes `probes/@swc+core.mjs`.

```js
// probes/bcrypt.mjs
import bcrypt from 'bcrypt';
assert.ok(bcrypt.compareSync('x', bcrypt.hashSync('x', 4)));
```

- Use the package for real. Importing it is often not enough, because many packages load their binary later.
- `assert` and `run(command, ...args)` are ready to use. `run('esbuild', '--version')` returns what the command prints.
- If the package needs another one, start the file with `// needs: vue@3`.
- Do not depend on the network once the package is installed.

Run it:

```sh
node scripts/probe.mjs bcrypt                  # scripts off
node scripts/probe.mjs bcrypt --with-scripts   # scripts on, to check the test itself
```

This downloads the package and runs its code on your machine. Use a container if you do not trust it.

## Correct a verdict

Edit the entry in `data/reviews.json`:

| Field | Meaning |
| :-- | :-- |
| `verdict` | `skip`, `depends`, `allow` or `unsettled` |
| `kind` | what sort of script it is, such as `message`, `download` or `native build` |
| `does` | what the script does, in one or two plain sentences |
| `without` | what happens if you skip it |
| `version`, `fingerprint` | the exact version you read, copied from `data/packages.json`. The lockfile check approves this version and no other |

Say in the pull request how you know: the line in the script, or what you ran and on which system.

Then run `npm test` and `npm run build`. The build writes the website to `dist/` and refreshes the tables in the README.

## Report a script that looks hostile

Do not open an issue with the details. Report it to npm with the "Report malware" button on the package page, so that they can take it down.
