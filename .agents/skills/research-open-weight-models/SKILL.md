---
name: research-open-weight-models
description: Find downloadable model weights, verify provenance and total vs active parameters, compare Hugging Face quantizations (GGUF, MLX, NVFP4), or update Unsloth file sizes and AA Progress. Use for model artifacts, including hardware.json. Route device specs and prices to research-ai-hardware.
---

# Research open-weight models

Help someone running a model locally find the right release, then verify what
they can download and how large it is. A model can have public weights and
community quants without an Unsloth dynamic quant.

For a lookup, return evidence without editing files. For an AA Intelligence
score or the dashboard's curated `open_weight` flag, use
[research-ai-models](../research-ai-models/SKILL.md). That flag alone cannot
establish file availability.

## Find weights across publishers

1. Start with the family and version, without an author, format or quant filter.
   Use [Hugging Face sorted by downloads](https://huggingface.co/models?sort=downloads&search=kimi+k3.1)
   or the equivalent API query below (Bash and Python 3). Replace the search text for each model.
   Downloads prioritize inspection. New releases can be far down the list.
   ```sh
   curl -fsSG https://huggingface.co/api/models --data-urlencode 'search=kimi k3.1' \
     -d 'sort=downloads&direction=-1&limit=100' -D /dev/stderr |
     python3 -c 'import json,sys; print(*[m["id"] for m in json.load(sys.stdin)], sep="\n")'
   ```
2. Check the original publisher, community conversions and Unsloth separately.
   Search spelling variants (spaces, hyphens, compact names), then the exact
   edition. Check the publisher's recent releases and follow pagination
   (`Link` with `rel="next"`) before reporting a miss. For Unsloth, also try
   [a family query](https://huggingface.co/api/models?author=unsloth&search=kimi&limit=100)
   without assuming a `-GGUF` suffix. A guessed URL returning 401/404, a gated
   repo or an incomplete search leaves availability unresolved. Check a known
   public repo for access failures and report the searches and limits.
3. Inspect `https://huggingface.co/api/models/<owner>/<repo>`, the card and
   actual weight files. Follow `cardData.base_model` (string or list) back to
   the original release. Cross-check provider, version, edition, date and
   architecture. Separate Pro from base, and label fine-tunes, pruned models,
   adapters and draft models. A card alone doesn't prove weights shipped.
   Distinguish public, gated and unverified access. Record license restrictions.
4. Report exact repo links, access, formats, provenance and gaps by variant.
   For example, a Kimi K3.1 query may surface Moonshot's Pro release,
   KarLexAI's KLX GGUFs and NVIDIA's NVFP4. None establishes a non-Pro release
   or a published Unsloth UD size. Recheck live listings each time.

## Parameters and sizes

- Prefer the original base checkpoint's `safetensors.total` for total parameters.
  Cross-check with the publisher's card or report, especially for packed or
  multimodal weights. Cite active parameters per token separately for MoE
  models. Leave them unknown without evidence. File bytes and quantized tensor
  counts cannot establish the active count.
- For sizes inspect `https://huggingface.co/api/models/<owner>/<repo>/tree/main?recursive=true&expand=false`.
  Follow all pages. Group by exact variant, format and quant. Count each
  required shard once, checking sequence and total. Exclude unrelated files
  and duplicate representations. Report partial sets as incomplete.
  Sum bytes before converting to decimal GB (10^9 bytes). Disk sizes alone
  cannot establish RAM or VRAM fit.

For a requested table, Progress or resource change, read
[dashboard updates](references/dashboard.md). For a Progress-only refresh,
start there and skip weight discovery unless identity is uncertain.
