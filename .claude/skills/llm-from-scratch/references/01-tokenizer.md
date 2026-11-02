# Lesson 1 — Tokenizer + encoding a corpus

## Concept (the why)

A neural network does math on numbers, not letters. So the very first job in any language
model is **tokenization**: turning text into a sequence of integers (and back again). The
mapping is arbitrary but must be consistent — the model only ever sees the integers.

The simplest possible tokenizer is **character-level**: every distinct character gets its
own integer id. It's tiny, has no dependencies, and is perfect for learning because there's
zero magic. The cost is that sequences are long (one token per character) and the model has
to relearn spelling.

Real LLMs use **subword (BPE)** tokenizers instead, which sit between characters and whole
words: common chunks like `ing` or ` the` become single tokens. That keeps sequences short
and the vocabulary manageable (~50k tokens). We'll *use* character-level for the whole
course because it keeps everything visible, but it's worth knowing what the grown-ups do.

## Code (runnable)

```python
# A complete character-level tokenizer in a dozen lines.
text = "hello world, this is a tiny corpus for learning."

# 1. Find the vocabulary: the set of unique characters, sorted for determinism.
chars = sorted(set(text))
vocab_size = len(chars)
print("vocab:", "".join(chars))
print("vocab_size:", vocab_size)

# 2. Build the two lookup tables: char -> int and int -> char.
stoi = {ch: i for i, ch in enumerate(chars)}   # "string to int"
itos = {i: ch for i, ch in enumerate(chars)}   # "int to string"

# 3. encode/decode are just list comprehensions over those tables.
def encode(s):
    return [stoi[c] for c in s]

def decode(ids):
    return "".join(itos[i] for i in ids)

ids = encode("hello")
print("encoded:", ids)
print("decoded:", decode(ids))
assert decode(encode(text)) == text   # round-trip must be lossless
print("round-trip OK")
```

Now turn the whole corpus into one long tensor of ids — this is the form every later
lesson consumes:

```python
import torch
data = torch.tensor(encode(text), dtype=torch.long)
print(data.shape, data.dtype)   # 1-D LongTensor, length == len(text)
print(data[:20])
```

## A peek at BPE (concept only, no need to run)

Byte-Pair Encoding starts from individual bytes/characters and repeatedly merges the most
frequent adjacent pair into a new token, until it hits a target vocab size. After training,
` the` or `tion` are single tokens. You don't need to implement it for this course; if you
want to see a production tokenizer in action later:

```python
# pip install tiktoken
import tiktoken
enc = tiktoken.get_encoding("gpt2")
print(enc.encode("hello world"))     # far fewer tokens than character-level
print(enc.decode(enc.encode("hi")))
```

The key insight: a tokenizer is *just a reversible map from text to integers*. Everything
fancy is an optimization of how many integers you need.

## Your turn

1. Replace `text` with a paragraph of your own and print `vocab_size`. Notice how it grows
   when you add capital letters, digits, or punctuation.
2. Add a line that prints the integer id of the space character: `print(stoi[" "])`.
3. Try `encode` on a character that isn't in your corpus (e.g. an emoji). What happens, and
   why? (It raises `KeyError` — the model literally has no id for an unseen symbol. Real
   tokenizers solve this by falling back to bytes.)

## Checkpoint

You should now be able to:
- Print a `vocab_size` for any text.
- Round-trip a string through `encode`/`decode` and get the original back (the `assert`
  passes).
- Produce a 1-D `torch.long` tensor `data` holding the entire corpus as integer ids.

If the round-trip `assert` fails, you almost certainly built `stoi`/`itos` from different
orderings — rebuild both from the same `sorted(set(text))`.
