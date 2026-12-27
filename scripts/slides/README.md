# Module slides

One deck per module. The source is `src/content/slides/<module id>.deck`, a plain text file that holds English and Arabic side by side. The build makes three files in `public/slides/`: `<id>.html` (both languages, self-contained, works offline), `<id>-en.pdf` and `<id>-ar.pdf`. Commit the built files: the app build only copies them.

```
npm i --no-save puppeteer-core @fontsource/cairo     # once; needs Google Chrome
node scripts/slides/build.mjs a5 b1                  # some modules
node scripts/slides/build.mjs                        # all modules
node scripts/slides/build.mjs a5 --no-pdf            # quick check while writing
```

The build picks the largest text size that fits each slide. It reports text that is too long or too small, diagram boxes that touch, and slides wider than the screen, for a laptop and a phone, in both languages. Fix the deck until it reports nothing.

## Writing a deck

```
# Section title || عنوان القسم
== cards : Slide title || عنوان الـ slide
> One or two sentences. **Bold**, `code`, <sub>, <sup>. || جملة أو اتنين.
- Title | Body | Example || العنوان | الشرح | مثال
!tip A note. || ملاحظة.
```

- ` || ` separates English from Arabic, ` | ` separates fields. Both sides need the same number of fields. A line without ` || ` is shared.
- Notes: `!tip`, `!warn`, `!fact`, `!like` (an analogy).
- Cover, contents and sources slides are added automatically. Sources come from the module; add more with `@src Label https://address`.

| Type | Items and options |
|---|---|
| `text`, `recap`, `chips` | one text per item; `chips` uses `c:` lines |
| `cards`, `layers`, `flow`, `cycle` | title, body, example; `cycle` has `mid:` |
| `cols` | `*` heading (`*+` good, `*-` bad), then its items |
| `table`, `heat` | first row is the header; `heat` uses `cols:` |
| `bars`, `segs` | label, value, text (`segs`: note before the text) |
| `line`, `scatter` | `x:`, `y:`, ticks and points |
| `steps`, `time`, `decide`, `myth`, `check` | two fields; `*` marks the highlighted or last item |
| `formula`, `code` | `f:` with `\frac{a}{b}`; code between `<<<` and `>>>` |
| `quad` | `y:` and `x:` axes, then four cells |
| `graph` | `n: id x y tone \| label \| note`, `e: from to \| label`, heights `h:` and `nh:` (phone) |

The app opens a deck at `#/slides/<id>?lang=en|ar` (`src/pages/SlidesPage.tsx`) and keeps the last slide per module in the store key `slides`.
