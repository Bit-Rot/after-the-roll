# After the Roll

[Play on GitHub Pages](https://bit-rot.github.io/after-the-roll/)

A Three.js prototype for the town between runs in a dice roguelite. Visit shopkeepers, play five-round dates across three scoring lanes, and improve a 12-card town deck. All four vendors have ten affection challenges and distinct services.

Select **Run** at Canal Bridge on the town map to simulate a run, earn Coins and Gems, and discover the next shop. Coins pay for gumball pulls and card merges. Gems buy dice upgrades from Rook. Shards from disenchanting cards pay for crafting. A flirt win pauses flirting with every vendor until the next completed run. Progress is saved in your browser.

Existing Marks balances convert to roughly two-thirds Coins and one-third Gems, the same split as new run rewards.

Each rival starts with one themed lane. Affection challenges add themed side lanes and increase buffs. Both sides can use the bonuses.

| Rival | Lane bonus |
| --- | --- |
| Rook | Ongoing cards have extra Power while they occupy the lane. |
| Pip | On Reveal cards gain Power when played there. |
| Iona | Cards gain Power when they move into the lane. |
| Sable | Cards gain Power when they sacrifice another friendly card there. |

## Development

Use Node.js 20 or newer.

```sh
npm ci
npm run dev
npm test
npm run build
```

The GitHub Actions workflow runs the rules tests and publishes `dist/` to GitHub Pages after a push to `main`.

## Playtest saves

Add a query string to the game URL to start from a temporary save.

| Query | Starting point |
| --- | --- |
| `?seed=1` | Seeded shuffles and dice for a repeatable session |
| `?fixture=late&seed=23` | Rook’s seventh challenge with the starter deck |
| `?fixture=upgraded&seed=23` | The same challenge with merged and swapped cards |
| `?fixture=workbench&seed=23` | All shops open, with spare cards, Coins, Gems, and Shards |

Fixture changes last for the current page session. Open the game URL without a fixture query to resume your regular save.

## Game art

The town illustration, four vendor portraits, 30 card fronts, and ten lane vignettes were created with the built-in ImageGen tool. The optimized WebP assets are under [public/art](public/art). The table inlays and fireflies are rendered with Three.js. Interface glyphs are from Phosphor.

<details>
<summary>ImageGen prompts</summary>

**Town**

Wide landscape 3:2 painted environmental game art for an original cozy fantasy roguelite dating card game. Elevated isometric aerial view of a densely detailed miniature night market built on an island on a dark teal canal, cobblestone streets lit by saffron window light, boathouses, dark gabled rooftops, tiny paper lanterns, mauve trees, tactile gouache brushwork on a midnight teal ground, tasteful amber highlights and vermilion shop awnings. Center left a prominent dicewright workshop with a brass geometric lit sign. Upper right an arcade with a visible gumball dome behind glass. Center upper red bindery, lower right candle salvage. A wide clear irregular plaza in foreground and footbridge along the bottom. Blue sky absent, map fills the frame. Storybook fantasy JRPG hand painted background, mature and warmly atmospheric, rich dark greens and tobacco browns. No characters close up, no letters, no text, no logos, no UI, no frame, no watermark.

**Portraits**

Square sprite atlas for an original fantasy dating card game. Exactly four separate equally sized square painted portraits in a clean flush 2 by 2 grid, vertical division exactly 50%, horizontal division exactly 50%, no gutters, no frame. Each is centered waist-up in their own shop, face clear and expressive. Upper left Rook, a handsome broad-shouldered olive-skinned adult man with black wavy hair peppered silver, short beard, rolled ivory sleeves and a teal leather dicewright apron in his warm brass workshop. Upper right Pip, a freckled brown-skinned adult nonbinary arcade mechanic with a short wavy burnt orange undercut, rolled sleeves and copper goggles near a giant gumball machine. Lower left Iona, a dark-skinned adult woman with black hair in thick braids, round spectacles, mint ribbon and red bookbinder apron in her bindery. Lower right Sable, a pale East Asian adult with long black hair, purple high collar and enigmatic smile among candles. Painterly gouache, graphic closeups, consistent color style, dark blue-green and garnet beside warm gold lantern light, cozy mature fantasy game. No letters text or icons.

**Cards**

Landscape 3:2 sprite atlas of twenty small unique original cozy fantasy card illustrations. EXACTLY five columns and four rows, each equal sized edge-to-edge rectangular painting, whole image divided into grid with NO gaps, no outer border and all cells same size. Center each object with generous safe margin. Each cell bright distinct still life with dramatic painterly chiaroscuro, dark moody teal, ochre, rose, gold, midnight blue. Row 1 left to right: bouquet of pink flowers with ribbon, embroidered empty chair, carved gold lucky button, berry pastry, green umbrella. Row 2: curling red ribbon, dancing leather shoes, sketchbook with a river painting, sealed love letter, lit lantern. Row 3: two silhouettes whispering by candle, clinking wine glasses, colored glass marbles, brass scale weight, red wax seal. Row 4: two blank tickets, blank ivory book page being turned, ornate museum key, string of tiny glowing party lights, brass measuring caliper. Hand painted fantasy card game prop art, lush storybook brushwork. No printed words, no text, no numbers, no UI, no card frames.

**Lanes**

A wide landscape sprite atlas of ten miniature locations for an original fantasy date card game. Exactly five equal columns and two equal rows flush with no gutters or outer margins. Each of the ten cells is an edge-to-edge 3:5 vertical gouache painting of a location at night, composed for a vignette where the middle of the scene remains recognizable under a small in-game lane title. Top row left to right: paved open market square with fountain, walkway with hanging golden lanterns, rose and red awning market pastry stall, stone steps beside teal water, gilded wooden night bandstand with empty chairs. Bottom row left to right: little wooden footbridge over teal water beside folded paper boats, warmly lit brass dicewright's work table, arcade roof under a purple night sky, bookbinder's dark green room with a hand press, candlelit alcove above reflections on a canal. Miniature textured painterly storybook art, rich deep forest green and smoldering amber, romantic and calm, clear broad shapes. No letters, text, numbers, UI, borders, graphic lines or watermark.

**Strategy cards**

Wide landscape 3:2 original cozy fantasy card game sprite atlas with exactly five columns and two rows. Ten equal pictorial cells flush, no gutters, no frames. Dark night-market still lifes, hand-painted gouache with warm lantern highlights, saturated moss green, saffron, garnet and deep turquoise. Clear bold silhouette, warm painterly light. Top row left to right: a glowing hinged brass dial with etched geometric marks; a tall brass standard on a miniature workbench; a bright golden arcade prize bell with red handle; a fresh cascade of carnival paper confetti above a mechanical prize slot; a small rolling wooden book cart holding leather books; bottom row left to right: a gold tasselled green silk bookmark sliding through pages; a leather book strap wrapped around two little books next to threaded tools; a burned candle wick on a candle maker's tray; antique salvage shears poised above scraps of ribbon; a small brazier full of glowing charcoal embers. Each cell only its own still life, centered each item in its own uniform rectangular frame, exact 5 by 2 sprite grid. No lettering, text, digits, icon overlays, UI, watermarks or outer frame.

</details>
