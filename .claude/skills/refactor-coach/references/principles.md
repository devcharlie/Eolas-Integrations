# Principle Catalogue

The teaching material for `refactor-coach`. Each entry follows the same shape:

- **Smell** — the recognizable signal in the user's code that this lesson applies.
- **Before / After** — a concrete, realistic transformation.
- **Why** — the reasoning, including the trade-off.
- **Generalization** — the "next time, when you see X…" takeaway the user carries forward.

Use these as the backbone of your findings, but always re-anchor the before/after in the
user's *actual* code. These examples teach you the shape of each lesson; your job is to
instantiate it on their snippet so the reasoning lands for their specific case.

A finding is only worth raising if its generalization transfers. If a fix is purely local
("rename this one variable") with no portable lesson, demote it to a one-line note.

## Table of contents

1. Intent-revealing naming
2. Function cohesion & single responsibility
3. Coupling & dependencies
4. Consistent levels of abstraction
5. Error & edge-case handling
6. Duplication vs. the rule of three
7. Control-flow simplification (guard clauses, early return)
8. Data modeling — make illegal states unrepresentable
9. Testability
10. Readability vs. cleverness
11. Cross-cutting habits (the synthesis material)

---

## 1. Intent-revealing naming

**Smell:** single-letter or generic names (`d`, `tmp`, `data`, `info`, `handle`, `flag`),
names that state the type instead of the meaning (`userList`, `strName`), booleans that
read ambiguously (`status`, `check`), or comments that exist only to explain a name.

**Before:**
```js
// minutes until the session token expires
const d = (exp - now) / 60000;
if (d < 5) refresh();
```

**After:**
```js
const minutesUntilExpiry = (expiresAt - now) / 60000;
if (minutesUntilExpiry < 5) refresh();
```

**Why:** A good name is documentation that can't go stale. The comment and the unit math
collapse into the name itself; the reader of `if (minutesUntilExpiry < 5)` needs no context
to understand the intent. Cost is essentially zero — longer names are free with
autocomplete, and the clarity compounds at every later read.

**Generalization:** When you find yourself writing a comment to explain what a variable
holds, put that explanation in the name and delete the comment. Name things for what they
*mean* (and their unit), not their type or shape.

---

## 2. Function cohesion & single responsibility

**Smell:** a function whose name contains "and," a long body with blank-line-separated
"paragraphs" each doing a different job, a function you can't summarize in one sentence, or
one that mixes I/O (fetching, printing, writing files) with computation.

**Before:**
```python
def process_orders(path):
    rows = []
    with open(path) as f:                 # parsing
        for line in f:
            parts = line.strip().split(",")
            rows.append(parts)
    total = 0                             # business logic
    for r in rows:
        total += float(r[2]) * int(r[3])
    print(f"Total revenue: ${total:.2f}") # presentation
    return total
```

**After:**
```python
def parse_orders(path):
    with open(path) as f:
        return [line.strip().split(",") for line in f]

def total_revenue(orders):
    return sum(float(o[2]) * int(o[3]) for o in orders)

def report_orders(path):
    orders = parse_orders(path)
    revenue = total_revenue(orders)
    print(f"Total revenue: ${revenue:.2f}")
    return revenue
```

**Why:** Each function now has one reason to change — file format, pricing rule, or output
format — so a change to one can't break the others. `total_revenue` is now a pure function
you can unit-test without touching the filesystem. The trade-off is more functions and a
little indirection; worth it once a function does more than one clearly nameable thing.

**Generalization:** When a function's name needs an "and," or you can't describe it in a
single sentence, it's doing too much — split along the seams where responsibilities change.
Especially: separate the part that *decides* from the part that *does I/O*.

---

## 3. Coupling & dependencies

**Smell:** a function that reaches into globals or singletons, constructs its own
dependencies (`new Database()` inside a handler), depends on concrete types it doesn't need
to, or knows too much about another module's internals (`order.customer.address.zip`).

**Before:**
```js
function sendWelcome(userId) {
  const db = new PostgresClient(process.env.DB_URL); // builds its own dep
  const user = db.query(`select * from users where id=${userId}`);
  new SmtpMailer("smtp.acme.com").send(user.email, "Welcome!");
}
```

**After:**
```js
function sendWelcome(userId, { users, mailer }) {
  const user = users.findById(userId);
  mailer.send(user.email, "Welcome!");
}
```

**Why:** The function no longer hard-wires *which* database or mailer it uses; callers pass
those in. That makes it testable with fakes, reusable across environments, and immune to
changes in connection setup. It also stops the SQL-injection footgun by going through a
repository method. Cost: the caller now has to wire dependencies — usually centralized in
one composition root, which is a feature, not a burden.

**Generalization:** When a function builds or imports the very thing it depends on, invert
it — take the dependency as a parameter. Depend on the narrow capability you need (an
interface), not the concrete implementation. Loose coupling is what makes code testable and
changeable.

---

## 4. Consistent levels of abstraction

**Smell:** within one function, high-level calls sit next to low-level fiddly detail — a
nice `validate(order)` on one line and raw byte-twiddling or array index math on the next.
The reader's altitude keeps lurching.

**Before:**
```python
def checkout(cart):
    order = build_order(cart)
    # suddenly low-level:
    tax = 0
    for item in order.items:
        if item.category in ("food", "books"):
            tax += item.price * 0.0
        else:
            tax += item.price * 0.085
    charge_card(order, order.subtotal + tax)
    send_confirmation(order)
```

**After:**
```python
def checkout(cart):
    order = build_order(cart)
    tax = calculate_tax(order)
    charge_card(order, order.subtotal + tax)
    send_confirmation(order)

def calculate_tax(order):
    EXEMPT = ("food", "books")
    return sum(0 if i.category in EXEMPT else i.price * 0.085
               for i in order.items)
```

**Why:** `checkout` now reads like a table of contents — every line is a step at the same
level, and you can grasp the whole flow in seconds. The tax detail is there when you want it,
named and isolated. This is the "single level of abstraction per function" rule: a function
should read as a coherent story, not a mix of prose and footnotes.

**Generalization:** When one line of a function is a named operation and the next is a loop
of arithmetic, extract the low-level part behind a name. Each function should operate at one
altitude.

---

## 5. Error & edge-case handling

**Smell:** the happy path is the only path; no handling for empty collections, `None`/`null`,
zero, negative numbers, off-by-one boundaries, or failed calls; errors swallowed silently
(`except: pass`); or one catch-all that hides the specific failure.

**Before:**
```python
def average(scores):
    return sum(scores) / len(scores)
```

**After:**
```python
def average(scores):
    if not scores:
        raise ValueError("average() requires at least one score")
    return sum(scores) / len(scores)
```

**Why:** The original throws an opaque `ZeroDivisionError` on empty input — a failure that
shows up far from its cause and tells the caller nothing useful. Naming the precondition
turns a confusing crash into a clear contract. The judgment call is *what* to do on the edge
(raise? return `None`? return `0`?) — and that choice should be deliberate and documented,
not an accident of which operator happened to run first.

**Generalization:** For every input, ask "what's the empty/zero/null/huge/negative case?"
Decide each boundary on purpose. Don't swallow exceptions — handle the specific ones you
expect and let the rest surface; a silent `except: pass` hides the bug you'll spend an hour
chasing later.

---

## 6. Duplication vs. the rule of three

**Smell:** the same block copy-pasted with tiny tweaks — *or* the opposite, a tortured
abstraction invented to unify two things that only coincidentally look alike.

**Before:**
```js
const usDiscount  = price - price * 0.10;
const euDiscount  = price - price * 0.20;
const ukDiscount  = price - price * 0.15;
```

**After:**
```js
const RATES = { US: 0.10, EU: 0.20, UK: 0.15 };
const applyDiscount = (price, region) => price - price * RATES[region];
```

**Why:** Three near-identical lines share one structure; pulling the varying part into data
means a new region is a one-line addition and a rate change happens in exactly one place.
The "rule of three" guidance matters here: don't abstract on the *first* duplication —
duplication is cheaper than the wrong abstraction. Wait until the third occurrence, when the
real pattern (and which parts actually vary) is clear.

**Generalization:** Two copies? Leave them — you don't yet know what truly varies. Three?
Now extract, and let *data* carry the differences rather than branching logic. But never
merge two things that are alike by coincidence; if they'd change for different reasons, keep
them apart even if they look identical today.

---

## 7. Control-flow simplification (guard clauses, early return)

**Smell:** an `if/else` pyramid marching rightward, the real work buried at the deepest
indentation level, `else` branches that just handle "the input was bad," or a boolean flag
threaded through to decide a final return.

**Before:**
```js
function getPrice(item) {
  if (item) {
    if (item.inStock) {
      return item.price * (1 - item.discount);
    } else {
      return null;
    }
  } else {
    return null;
  }
}
```

**After:**
```js
function getPrice(item) {
  if (!item || !item.inStock) return null;
  return item.price * (1 - item.discount);
}
```

**Why:** Guard clauses handle the exceptional/invalid cases up front and return, so the main
logic lives unindented at the bottom where the eye expects the function's *purpose*. Nesting
depth is a rough proxy for how hard code is to follow; flattening it is one of the cheapest
readability wins. The minor cost — more `return` points — is almost always worth it.

**Generalization:** When indentation creeps past two or three levels, invert your conditions
and return early on the bad cases. Push the happy path to the left margin. Deep nesting is
usually a stack of unstated preconditions — name each and exit on it.

---

## 8. Data modeling — make illegal states unrepresentable

**Smell:** a cluster of booleans or optional fields that can contradict each other
(`isLoading`, `isError`, `data` all settable at once); "stringly-typed" values where an enum
belongs; invariants enforced by scattered `if` checks instead of by the shape of the type.

**Before:**
```ts
interface Request {
  isLoading: boolean;
  isError: boolean;
  data?: Response;
  error?: string;
}
// nothing stops { isLoading: true, isError: true, data: {...} }
```

**After:**
```ts
type Request =
  | { status: "loading" }
  | { status: "success"; data: Response }
  | { status: "error"; error: string };
```

**Why:** The first version has 2³ × optional combinations, most of them nonsensical, and
every consumer must defensively check that loading isn't *also* error. The discriminated
union admits only the three states that can actually occur — the compiler now guarantees
`data` exists exactly when `status === "success"`. Bugs that were runtime checks become
impossible to express. Cost: a slightly more deliberate type up front, repaid every time you
read or branch on it.

**Generalization:** When you see several booleans/optionals that "shouldn't" be set together,
model the states explicitly as a union/enum so the bad combinations can't be written.
Prefer making illegal states unrepresentable over remembering to check for them.

---

## 9. Testability

**Smell:** logic you can't test without spinning up a database, network, clock, or random
source; functions that read the current time or `Math.random()` internally; business rules
entangled with framework or I/O code so there's no seam to test through.

**Before:**
```python
def is_expired(token):
    return token.created_at + 3600 < time.time()  # hidden clock dependency
```

**After:**
```python
def is_expired(token, now):
    return token.created_at + 3600 < now
```

**Why:** Passing `now` in turns an untestable function (whose result depends on the wall
clock) into a pure one you can verify with `is_expired(tok, now=tok.created_at + 3601)`.
The same move applies to randomness, UUIDs, and external calls: inject the source of
nondeterminism. Hard-to-test code is usually a *design* signal, not a testing-tool problem —
the friction is telling you the dependencies are tangled.

**Generalization:** When something is hard to test, treat that as feedback about the design,
not a chore. Pull side effects and nondeterministic inputs (time, randomness, I/O) out to
the edges and pass them in, leaving a pure, easily-tested core.

---

## 10. Readability vs. cleverness

**Smell:** dense one-liners that take a minute to decode, nested ternaries, clever bitwise
tricks where arithmetic would read clearly, or "look how few lines" code that sacrifices the
next reader's comprehension. Premature micro-optimization falls here too.

**Before:**
```js
const r = a.filter((x,i)=>a.indexOf(x)===i).reduce((o,k)=>(o[k]=(o[k]||0)+1,o),{});
```

**After:**
```js
const counts = {};
for (const item of items) {
  counts[item] = (counts[item] || 0) + 1;
}
```

**Why:** The terse version is fewer characters but actively misleading — the dedupe filter
is pointless given the counting, and the comma-operator trick obscures intent. Code is read
far more often than written; the clearest version that's fast *enough* wins. Optimize for
the maintainer's understanding first, and reach for cleverness only where a profiler proves
it's needed.

**Generalization:** If you'd have to study your own line to re-understand it next month,
rewrite it plainly. Clever is a cost you pay every future read; spend it only where measured
performance actually demands it.

---

## 11. Cross-cutting habits (the synthesis material)

These are the meta-lessons to reach for in **The big picture** close-out — the habits that,
once adopted, prevent whole categories of the findings above:

- **Name first, comment second.** Most explanatory comments are a naming opportunity in
  disguise. (Feeds #1.)
- **One function, one job, one altitude.** If you can't name it in a sentence at a single
  level of abstraction, split it. (Feeds #2, #4.)
- **Push effects to the edges, keep a pure core.** Decisions in the middle, I/O at the
  boundary — this single habit drives better coupling *and* testability. (Feeds #3, #9.)
- **Handle the edges on purpose.** Empty, null, zero, boundary — decide each deliberately
  rather than letting an operator decide for you. (Feeds #5.)
- **Let the types/data carry the rules.** Whenever you're enforcing an invariant with
  scattered `if`s, ask whether the data model could make the bad state impossible instead.
  (Feeds #6, #8.)
- **Optimize for the reader.** Clarity is the default; cleverness and performance hacks must
  earn their place. (Feeds #7, #10.)

When closing a review, name the one or two of these that would have prevented the most
findings for *this* user — that's the durable upgrade, the thing worth more than any single
fix.
