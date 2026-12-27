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

---

{{< slide class="title" background-color="#003478" >}}
<div class="titlebox panel">
<h1>Title Slide</h1>
<h2>Over a dark colour or picture</h2>
<p class="byline">Course · Session 1</p>
</div>

---

<p class="dc-kicker">Process</p>

## Boxes, Arrows, Terminal

<div class="dc-flow"><div class="dc-node">Collect</div><div class="dc-arrow">→</div><div class="dc-node red">Check<div class="dc-owner">Data team</div></div><div class="dc-arrow">→</div><div class="dc-node dark">Report</div></div>
<div class="dc-term"><span class="p">$</span> <span class="c">ls -l</span><br><span class="o">total 2</span> <span class="cm"># two files</span></div>
<p class="dc-quote">A quote or a rule to remember.</p>

---

## Goal, Tasks, Steps

<div class="dc-goal">Goal</div>
<div class="dc-tasks"><div class="dc-task"><h4>Task A</h4><ul><li>step 1</li><li>step 2</li></ul></div><div class="dc-task"><h4>Task B</h4><ul><li>step 1</li></ul></div></div>
<div class="dc-grid three"><div class="dc-card"><h3>Blue</h3><p>main</p></div><div class="dc-card red"><h3>Red</h3><p>warning</p></div><div class="dc-card green"><h3>Green</h3><p>good</p></div></div>

---

{{< slide class="fs60" >}}
# Table and Drawing

<table class="plain"><thead><tr><th>Level</th><th>Meaning</th></tr></thead><tbody><tr><td class="lv">High</td><td>act now</td></tr><tr><td class="lv">Low</td><td class="hl">watch</td></tr></tbody></table>
<svg class="dg" viewBox="0 0 860 120"><rect class="bx" x="10" y="20" width="240" height="70" rx="6"/><text class="t-c t-b" x="130" y="62">Input</text><path class="ln" d="M250 55H610"/><rect class="bx-b" x="610" y="20" width="240" height="70" rx="6"/><text class="t-c t-w" x="730" y="62">Output</text></svg>
