---
title: Page features
---
## Organization blocks

{{< org "gsu" >}}
GSU-ONLY: run this on **ARC**.
{{< /org >}}

{{< not-org "gsu" >}}
NOT-GSU: run this on *any* Linux computer.
{{< /not-org >}}

Try [`?org=gsu`](?org=gsu), [`?org=molnar`](?org=molnar) and [`?org=none`](?org=none). Inline: {{< org-inline "gsu" >}}INLINE-GSU{{< /org-inline >}}.

## Math and code

Inline $e^{i\pi} = -1$ and

$$\int_0^1 x^2\,dx = \tfrac{1}{3}$$

```python
def area(radius: float) -> float:
    """Area of a circle"""
    return 3.14159 * radius ** 2
```

Long names in code wrap on a phone: `python3 -m pytest test_tokenize.py::test_digits_are_stripped_from_every_token_in_the_corpus`

<a class="button primary" href="#diagram">A link as a button</a>

## Diagram

```mermaid
flowchart LR
  A[Shared theme] --> B[Hub] & C[Classes] & D[Tutorials]
```

## Table and publication

| Repo | Holds |
|---|---|
| theme | layouts, slides, brands |
| site | content |

{{< publication "helbing1995social" >}}

## Notebooks

Names in code style lead to the notebook: `notebooks/01-intro.ipynb`, `02-next.ipynb`.

## Audio

{{< podcast src="/silence.wav" title="Listen to one second of silence" >}}
