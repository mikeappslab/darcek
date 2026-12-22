import assert from "node:assert/strict";
import {
  lessons,
  generate,
  notebook,
  taskFor,
  advanceLesson,
  solveTask,
  remaining,
  creditLegacyProgress,
  words,
} from "./learning.ts";

assert.ok(words.length >= 100);
let count = 0;
for (const id of lessons.flat())
  for (let difficulty = 0; difficulty < 3; difficulty++)
    for (let n = 0; n < 300; n++) {
      const { kind, hint, title, answers, options } = generate(id, difficulty);
      const [x, y, z] = (hint.match(/\d+/g) || []).map(Number);
      let expected;
      switch (id) {
        case "sum":
        case "signal":
        case "list":
          expected = x + y;
          break;
        case "compare":
          expected = Math.max(...options.map(Number));
          break;
        case "multiply":
          expected = x * y;
          break;
        case "divide":
          expected = x / y;
          break;
        case "measure":
        case "timber":
        case "change":
          expected = x - y;
          break;
        case "code":
        case "series":
        case "sequence":
          assert.equal(y - x, z - y);
          expected = z + y - x;
          break;
        case "load":
          expected = Array.from(hint).length;
          break;
        case "clock":
          expected = (x % 12) * 60 + y;
          break;
        case "pay": {
          const [euros, cents = 0] = title
            .split("|")[0]
            .match(/\d+/g)
            .map(Number);
          expected = euros * 100 + cents;
          break;
        }
      }
      if (expected !== undefined) {
        assert.ok(
          Number.isInteger(expected) && expected >= 0 && expected < 1000,
          id,
        );
        assert.equal(answers[0], String(expected), id);
        count++;
      }
      assert.ok(answers.length && answers.every(Boolean), id);
      if (kind === "memory")
        assert.deepEqual(
          options.slice().sort(),
          [...answers, ...answers].sort(),
        );
      else if (kind === "pipe")
        assert.ok(["┐└┐└", "┘┌┘┌"].includes(answers.join("")));
      else if (["choice", "sort", "star", "repeat"].includes(kind)) {
        assert.equal(new Set(options).size, options.length, id);
        assert.ok(
          answers.every((a) => options.includes(a)),
          id,
        );
      }
    }
assert.ok(count >= 10000);
const b = notebook();
let cash = 0;
for (let pass = 0; pass < 2; pass++)
  for (let m = 0; m < 8; m++) {
    assert.equal(remaining(b, m) > 0, !pass);
    b.sessions[m] = taskFor(b, m, 0);
    for (let step = 0; step < lessons[m].length; step++) {
      assert.equal(b.sessions[m].step, step);
      cash += solveTask(b, m);
      assert.equal(solveTask(b, m), 0);
      advanceLesson(b, m);
    }
    assert.equal(advanceLesson(b, m), undefined);
    assert.equal(remaining(b, m), 0);
  }
assert.equal(cash, 1020);
for (const s of Object.values(b.stats)) {
  assert.equal(s.level, 2);
  assert.equal(s.recent.length, 10);
  assert.equal(s.solo, s.total);
}
b.sessions[0] = taskFor(b, 0, 0);
for (let i = 0; i < 2; i++) {
  b.sessions[0].help = true;
  solveTask(b, 0);
  advanceLesson(b, 0);
}
assert.ok(Object.values(b.stats).some((s) => s.miss > 0 || s.level === 1));
assert.equal(b.practice.length, 2);
assert.equal(new Set(b.practice).size, 2);
console.log(
  count,
  "generated answers checked, all missions and rewards passed",
);

const part = notebook();
part.sessions[0] = taskFor(part, 0, 2);
assert.equal(creditLegacyProgress(part), 40);
assert.equal(solveTask(part, 0), 20);
const restored = JSON.parse(JSON.stringify(part));
assert.equal(creditLegacyProgress(restored), 60);
assert.equal(remaining(restored, 0), 80);
assert.equal(solveTask(restored, 0), 0);
advanceLesson(restored, 0);
assert.equal(restored.sessions[0].step, 3);

import {
  discoveries,
  discoveryTask,
  startDiscovery,
  finishDiscovery,
  discoveryState,
} from "./discoveries.ts";
import { dist, stops, surface } from "./trails.ts";
assert.equal(discoveries.length, 24);
for (const d of discoveries) {
  assert.ok(surface(d.x, d.z).distance < 1);
  assert.ok(stops.every((p) => dist(d, p) > 13));
  for (let l = 0; l < 3; l++)
    for (let i = 0; i < 100; i++) {
      const task = discoveryTask(d.id, l);
      assert.equal(task.title.split("|").length, 2);
      assert.ok(task.options.includes(task.answers[0]));
      assert.equal(new Set(task.options).size, task.options.length);
    }
}
const world = notebook();
delete world.discoveries;
for (const d of discoveries) {
  const first = startDiscovery(world, d.id);
  assert.equal(startDiscovery(world, d.id), first);
  assert.equal(finishDiscovery(world, d.id), 25);
  assert.equal(finishDiscovery(world, d.id), 0);
  const restored = JSON.parse(JSON.stringify(world));
  const second = startDiscovery(restored, d.id);
  assert.notDeepEqual(
    [second.task.title, second.task.answers],
    [first.task.title, first.task.answers],
  );
  assert.equal(finishDiscovery(restored, d.id), 25);
  assert.equal(
    discoveryState(restored).completed.filter((id) => id === d.id).length,
    1,
  );
}
assert.equal(discoveryState(world).completed.length, 24);
for (let m = 0; m < lessons.length; m++) {
  const book = notebook();
  book.sessions[m] = taskFor(book, m, 0);
  const sequence = book.orders[m].slice();
  for (let i = 0; i < sequence.length; i++) {
    solveTask(book, m);
    advanceLesson(book, m);
  }
  book.sessions[m] = taskFor(book, m, 0);
  assert.notDeepEqual(book.orders[m], sequence);
  assert.deepEqual(book.orders[m].slice().sort(), lessons[m].slice().sort());
}
console.log(
  "24 road discoveries, rewards, replay and randomized school orders passed",
);
