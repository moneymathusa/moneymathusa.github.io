# Money Math USA

Ten free US personal finance calculators, with a paycheck page for every state and D.C. Plain HTML, CSS and JavaScript. No dependencies, cookies or tracking.

- `src/js/data.js`: tax numbers for one year, each with its official source
- `src/js/engine.js`: tax math, shared by the paycheck, hourly, self-employed and quarterly calculators
- `src/js/calcs.js`: the calculators
- `src/content/`: page text
- `docs/`: the built site, made by `build.js` and not stored here. GitHub tests, builds and publishes it after every change.

```
node --test       # check the math against official examples
node build.js     # build docs/
node serve.js     # preview at http://localhost:4173
```

Estimates only, not financial or tax advice. Found a wrong number? Please open an issue with a link to the official source.
