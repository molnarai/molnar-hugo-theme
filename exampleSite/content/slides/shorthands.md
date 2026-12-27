---
title: "Slide shorthands"
description: All shorthands and classes for slides
type: slides
weight: 1
footer: "Shorthands | Péter Molnár"
---
# Slide Shorthands

One deck, every brand: add `?org=gsu`

---

## Text and Speaker Notes

- A line of three dashes starts a new slide
- **Markdown** works as on pages, with $E = mc^2$
- {{< frag c="This appears on the next click" >}}

{{% note %}}
Speaker notes: press **S**.
{{% /note %}}

---

{{< slide class="section" >}}
# Section Divider

`{{</* slide class="section" */>}}`

---

{{< slide class="fs60" >}}
<p class="kicker">Kicker</p>

# Cards and Columns

<div class="cols3 eq">
<div class="card"><span class="hd">Card</span>Main point in the brand's main colour.</div>
<div class="card warn"><span class="hd">Card warn</span>Emphasis in the brand's accent.</div>
<div><p class="stat">42%</p><p class="stat-l">a headline number</p></div>
</div>

<p class="sub">Subheading</p>

A <span class="term">term</span> inside a sentence.

---

## Code

```python
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)
```

---

## Diagram

```mermaid
flowchart LR
  A[Markdown] --> B[Hugo] --> C[Slides]
```

---

{{% section %}}

## Vertical Stack

Press down.

---

## Second Slide of the Stack

{{% /section %}}

---

{{< slide org="gsu" >}}
## Only for GSU

ORG-SLIDE

---

## Organization Blocks

{{< org "gsu" >}}
GSU-ONLY: read the book through the *GSU library*.
{{< /org >}}
{{< not-org "gsu" >}}
NOT-GSU: public link.
{{< /not-org >}}

---

## A Slide That Is Too Tall

Paragraph 1 is here to fill the slide.

Paragraph 2 is here to fill the slide.

Paragraph 3 is here to fill the slide.

Paragraph 4 is here to fill the slide.

Paragraph 5 is here to fill the slide.

Paragraph 6 is here to fill the slide.

Paragraph 7 is here to fill the slide.

Paragraph 8 is here to fill the slide.

Paragraph 9 is here to fill the slide.

Paragraph 10 is here to fill the slide.

Paragraph 11 is here to fill the slide.

Paragraph 12 is here to fill the slide.

Paragraph 13 is here to fill the slide.

Paragraph 14 is here to fill the slide.

Paragraph 15 is here to fill the slide.

Paragraph 16 is here to fill the slide.

---

{{< slide content-image="/imgs/picture.svg" >}}

---

{{< slide background-image="/imgs/picture.svg" state="jitter" >}}
<div class="background-box">

## Break

Back in 10 minutes

</div>
