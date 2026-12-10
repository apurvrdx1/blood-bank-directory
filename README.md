# Blood Bank Directory

A small open-source library that powers a directory of blood banks and the blood they have in stock.
Volunteers use it to answer questions like "which banks near me have O- right now?" and "which banks
are running low and need a donation drive?".

> All names, cities and numbers in this repo are made up. It is a demo project and does not describe
> any real hospital or blood service.

## What it does

```js
import { createDirectory, addBank, updateStock, banksWithType, lowStock, totalUnits } from 'blood-bank-directory';

const dir = createDirectory();
addBank(dir, { id: 'maple', name: 'Maple Row Donor Centre', city: 'Fernvale', stock: { 'O-': 12 } });
updateStock(dir, 'maple', 'O-', -2);   // → 10
banksWithType(dir, 'O-');              // banks with O-, most units first
lowStock(dir, 5);                      // every type at or below 5 units, lowest first
totalUnits(dir, 'O-');                 // → 10
```

No dependencies. Node 20 or newer.

```sh
npm test
```

## Asking for help

We are a volunteer project and don't have much time to write code. If you have a task that a
contributor (or a donated AI coding session through tokenSanta) could pick up:

1. Open a new issue with the **tokenSanta request** form.
2. Describe what needs doing and how we'll know it's done (acceptance criteria).
3. Pick a size and give the test command (`npm test`).

The form adds the `token-santa` label. Only issues with that label are picked up, and a pull request
is only opened if `npm test` passes after the change. Every such PR says it was made with Claude Code.
A maintainer still reviews and merges each one.
