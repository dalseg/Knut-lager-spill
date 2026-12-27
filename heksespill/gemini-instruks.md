# Heksespillet – instruks til Gemini for grafikken

Knuts idé (desember 2026). Denne fila er bare grafikken. Spillet er ikke bygget ennå.

## Slik gjør du det

1. Åpne en **ny chat** i Gemini (gemini.google.com).
2. Lim inn **ett bilde om gangen** (boksene under). Vent til bildet er ferdig før du sender neste.
3. Fra og med figurark 2: **last opp figurark 1 som vedlegg** sammen med teksten, så Gemini tegner i samme stil.
4. Last ned hvert bilde (nedlastingsknappen oppe til høyre på bildet). Lagre med navnet som står i overskriften, f.eks. `figurark1.jpg`, `bakgrunn-klippen.jpg`.
5. Når alle er lastet ned, sier du fra, så klipper jeg ut figurene og setter dem inn i spillet (samme metode som halvgudspillet).

**Viktige regler**
- Ikke skriv Harry Potter, Galtvort eller andre kjente navn i Gemini. Da kan Gemini nekte, og da nekter den resten av chatten. Skjer det: start en ny chat.
- Figurarkene har **knallgrønn bakgrunn** så de kan klippes ut. Derfor skal ingen figurer være grønne (edderkoppene er lilla, slangen er lilla osv.).
- Ser en figur feil ut, skriv f.eks. «Same image, but make the spider in the middle bigger». Da trenger du ikke starte på nytt.

---

## Historien i rekkefølge (slik bildene er tenkt brukt)

1. **Klippen** – Grr står på en høy klippe. Trollmannen Ulvar viser vei. Man lærer tryllestaven.
2. **Dalen** – slåsskamper til fots mot slemme hekser og slemme trollmenn.
3. **Edderkoppskogen** – 15 edderkopper, og så **kjempeedderkoppen** (mini-boss).
4. **Kosteskaftet** – kjempeedderkoppen voktet det. Når den er slått, får Grr kosteskaftet.
5. **Flyturen** – 1000 km/t gjennom himmelen til slottet (unngå skyer, flaggermus og slemme hekser på kost).
6. **Det forheksete slottet** – sovemuren. Bobleformelen drar den vekk.
7. **Tronsalen** – heksa Skarnhild med slangestaven (den ekte bossen).
8. **Slutten** – Grr kutter slangestaven, magien forsvinner, de 3 prinsessene blir levende igjen.

Navnene Ulvar, Skarnhild og Skarnslottet har jeg funnet på. Knut kan bytte dem.

---

## Knappoppsett (Xbox-kontroll)

| Knapp | Til fots | På kosteskaftet |
|---|---|---|
| Venstre joystick | Gå | Styre |
| **A** | Hopp | Opp |
| **X** | Skyteformel (vanlig angrep) | Skyteformel |
| **Y** | Løfteformel «Kadibandingas» | Løfteformel |
| **B** | Knuseformel | Knuseformel |
| **LB** | «Kiro» – trekke ting til seg | samme |
| **RB** | «Karu» – skyve ting bort | samme |
| **RT** (den bøyde knappen) | – | **FART!** (opp til 1000 km/t) |
| Pil opp | Bobleformel (får den i slottet) | |
| Pil venstre | Usynlighetsformel | |
| Pil høyre | Bytteformel (større / annen farge) | |
| Start | Pause | |

Man starter med skyteformelen. De andre formlene får man etter hvert. «Kiro-Karo» ble også nevnt som løfteformel, så Knut kan velge hvilket navn løfteformelen skal ha.

---

## Stil (står også i hver prompt)

Søt, fargerik tegneseriestil for barn, tykke mørke konturer, flate farger. Figurene sett fra siden og vendt mot høyre. Samme stil som halvgudspillet.

---

## Figurark 1 – Grr (`figurark1.jpg`)

```
Create a square image (2048x2048) that is a sprite sheet for a children's video game. Layout: a 3x3 grid of 9 separate drawings, evenly spaced, each one fully inside its own cell, nothing touching or overlapping. Background: one flat solid pure green color (#00FF00) everywhere, no gradient, no floor, no shadows, no grid lines, no text, no labels.

Style: cute, colorful cartoon for young children, thick dark outlines, flat bright colors, simple shapes, side view, facing right, full body.

The hero is "Grr", a brave little young wizard kid (about 6 years old) with wild spiky orange hair, big round friendly eyes, flying goggles pushed up on the forehead, a short purple cape with small yellow stars, an orange tunic, brown boots. Grr holds a short wooden magic wand with a glowing light-blue crystal at the tip. No glasses, no scars, no scarf, no school uniform. Do not use any green on the character.

The 9 drawings, row by row:
1. Grr standing, holding the wand.
2. Grr walking (mid-step).
3. Grr jumping, knees bent, arms up.
4. Grr casting a spell, wand pointed forward, small blue sparkles at the tip.
5. Grr riding a magic broomstick, sitting on it sideways view, calm flight.
6. Grr riding the broomstick super fast, leaning forward, goggles on the eyes, hair and cape blown back, speed lines and a sparkly blue trail behind the broom.
7. Grr hurt, eyes squeezed shut, little stars around the head.
8. Grr asleep standing up, eyes closed, "Z Z" bubbles above the head.
9. Grr invisible: only a light-blue glowing see-through outline of Grr.

The broomstick: a wooden handle with golden bands and a bundle of orange and yellow straw, with small sparkles. Keep Grr looking exactly the same in all 9 drawings.
```

## Figurark 2 – Trollmannen og de slemme (`figurark2.jpg`)

Last opp figurark1.jpg sammen med teksten.

```
Create a new square sprite sheet (2048x2048) in exactly the same cartoon style as the attached image: 3x3 grid of 9 separate drawings, nothing touching, flat solid pure green (#00FF00) background, no shadows, no floor, no text. Side view, full body, thick dark outlines, flat bright colors. No green on any character.

1. Ulvar, a kind old wizard (the hero's guide): long white beard, tall blue pointed hat with a silver moon, blue robe, a tall wooden staff with a glowing white orb, a friendly smile. Standing, facing right.
2. Ulvar pointing forward with his staff, showing the way.
3. Ulvar waving hello.
4. A mean witch (enemy): grey-purple skin, pointy crooked black hat, ragged dark purple dress, red eyes, an angry grin, holding a crooked black wand. Standing, facing LEFT.
5. The mean witch casting a spell, facing LEFT, a small red spark at the wand.
6. The mean witch flying on a black ragged broomstick, facing LEFT.
7. A mean wizard (enemy): grumpy face, black spiky beard, dark red robe with black zigzags, a dark red hat with a bent tip, holding a black staff with a red crystal. Standing, facing LEFT.
8. The mean wizard casting a spell, facing LEFT, a red spark at the staff.
9. The mean witch or wizard defeated: lying on the ground, dizzy with swirly eyes and little stars.

The enemies should look silly-mean, not scary, because the game is for a 5-year-old.
```

## Figurark 3 – Edderkoppene (`figurark3.jpg`)

Last opp figurark1.jpg sammen med teksten.

```
Create a new square sprite sheet (2048x2048) in exactly the same cartoon style as the attached image: 3x3 grid of 9 separate drawings, nothing touching, flat solid pure green (#00FF00) background, no shadows, no floor, no text. Thick dark outlines, flat bright colors, cute and silly, not scary. No green on any spider.

1. A small spider enemy: round dark purple body, 8 legs, big cartoon eyes, little fangs, orange spots. Walking, side view, facing LEFT.
2. The same small spider, other step of the walk (legs in a different position).
3. The small spider hanging upside down from a white silk thread from the top of the cell.
4. A GIANT spider mini-boss, much bigger (filling the whole cell): dark purple and black hairy body, orange hourglass pattern, 6 glowing yellow eyes, a small crown of thorns on the head. Standing, facing LEFT.
5. The giant spider attacking: rearing up on its back legs, front legs raised, mouth open, facing LEFT.
6. The giant spider shooting a ball of sticky white web from its mouth, facing LEFT.
7. The giant spider defeated: flipped on its back, legs curled, swirly dizzy eyes, little stars.
8. A round sticky white spider web (a big web, to hang between trees).
9. A small ball of white sticky web (a projectile).
```

## Figurark 4 – Heksa Skarnhild, bossen (`figurark4.jpg`)

Last opp figurark1.jpg sammen med teksten.

```
Create a new square sprite sheet (2048x2048) in exactly the same cartoon style as the attached image: 3x3 grid of 9 separate drawings, nothing touching, flat solid pure green (#00FF00) background, no shadows, no floor, no text. Thick dark outlines, flat bright colors. No green on any character.

The final boss: Skarnhild, the evil queen witch. Tall, pale lilac skin, long wild black-and-silver hair, a tall crooked black hat with a purple jewel, a long dark purple and black dress with a high spiky collar, a black cape with red lining, yellow eyes, a wicked grin. She holds a magic staff shaped like a purple snake: the snake's head is on top with 2 glowing yellow eyes and an open mouth. Facing LEFT. Spooky but not too scary, for a 5-year-old.

1. Skarnhild standing, holding the snake staff.
2. Skarnhild shooting lightning: snake staff pointed forward, yellow lightning bolt coming out of the snake's mouth.
3. Skarnhild shooting fire: a big orange fireball coming out of the snake's mouth.
4. Skarnhild lifting the staff high above her head with both hands, purple magic swirling around the snake head.
5. Skarnhild defeated: sitting on the floor, dizzy, swirly eyes, hat crooked, stars around the head.
6. The snake staff alone, glowing, standing upright.
7. The snake staff broken in two pieces, cut in the middle, the snake eyes closed, a little puff of smoke.
8. A lightning cage: a round cage made of yellow crackling lightning bolts (empty inside, to trap the hero).
9. A big spooky throne: black stone, purple cushion, carved snake heads on the armrests.
```

## Figurark 5 – Prinsessene og slottet (`figurark5.jpg`)

Last opp figurark1.jpg sammen med teksten.

```
Create a new square sprite sheet (2048x2048) in exactly the same cartoon style as the attached image: 3x3 grid of 9 separate drawings, nothing touching, flat solid pure green (#00FF00) background, no shadows, no floor, no text. Thick dark outlines, flat bright colors. No green on any character.

Three original princesses, each standing, front view, full body:
- Princess 1: dark brown curly hair, yellow dress, small golden crown.
- Princess 2: long red braid, light blue dress, silver tiara.
- Princess 3: short black hair with a bow, pink dress, crown with a red jewel.

1. Princess 1 turned to grey stone (a stone statue, cracks, same pose).
2. Princess 2 turned to grey stone.
3. Princess 3 turned to grey stone.
4. Princess 1 alive and happy, waving.
5. Princess 2 alive and happy, jumping with joy.
6. Princess 3 alive and happy, clapping.
7. The "sleep wall": a stone castle wall section with purple sleepy fog flowing out of it, little "Z" letters floating in the fog.
8. A big wooden castle door with iron bands and a snake-shaped door knocker.
9. A big golden trophy with a star on top (for winning the game).
```

## Figurark 6 – Formlene (effekter) (`figurark6.jpg`)

Last opp figurark1.jpg sammen med teksten.

```
Create a new square sprite sheet (2048x2048) in exactly the same cartoon style as the attached image: 3x3 grid of 9 separate magic spell effects, nothing touching, flat solid pure green (#00FF00) background, no shadows, no text. Bright glowing cartoon effects. Do not use any green.

1. Shooting spell: a glowing light-blue magic star-bolt flying to the right, with a short sparkly tail.
2. Smashing spell: a big cartoon burst/explosion, orange and yellow, with little stone pieces flying.
3. Pulling spell: a light-blue swirling beam with arrows pointing LEFT (toward the caster).
4. Pushing spell: a white-and-blue wind wave with arrows pointing RIGHT (away from the caster).
5. Lifting spell: a column of golden sparkles going upward, with a small arrow pointing up.
6. Bubble spell: a big shiny soap bubble, see-through with rainbow shine.
7. Change spell: a swirl of pink and purple sparkles with little hearts and stars.
8. Invisibility spell: a puff of light-blue glittery smoke.
9. The enemies' spell: a red angry magic bolt flying to the LEFT, with a dark red tail.
```

## Figurark 7 – Ting og hindringer (`figurark7.jpg`)

Last opp figurark1.jpg sammen med teksten.

```
Create a new square sprite sheet (2048x2048) in exactly the same cartoon style as the attached image: 3x3 grid of 9 separate objects, nothing touching, flat solid pure green (#00FF00) background, no shadows, no text. Thick dark outlines, flat bright colors. No green.

1. A red heart (health).
2. A wooden crate with metal corners (can be lifted with magic).
3. A big grey boulder (can be smashed).
4. A glowing magic lantern on a pole (checkpoint), lit with a warm yellow light.
5. A magic spell book, purple cover with a golden star (gives a new spell).
6. The magic broomstick alone, floating and glowing, with sparkles around it (the reward). Wooden handle with golden bands, orange and yellow straw.
7. A small black bat with purple wings, flapping, facing LEFT (obstacle in the sky).
8. A dark grey storm cloud with a small lightning bolt (obstacle in the sky).
9. A floating golden star (collectible).
```

---

## Bakgrunner (brede bilder, 16:9)

Bakgrunnene skal **ikke** ha grønn bakgrunn. De skal være vanlige, brede bilder uten figurer, så Grr og fiendene kan gå oppå. Last opp figurark1.jpg sammen med hver av dem.

Start hver bakgrunn med denne linjen, og legg til beskrivelsen under:

```
Create a wide landscape background image (16:9) for a side-scrolling children's video game, in the same cute cartoon style as the attached image: thick outlines, bright flat colors. No characters, no people, no animals, no text. The bottom fifth of the image is flat ground the hero can walk on.
```

**`bakgrunn-klippen.jpg`**
```
A very tall rocky cliff top high above a valley at sunrise, soft pink and orange sky, fluffy clouds below, small purple flowers, a winding path going down to the right, a magical castle far away on the horizon.
```

**`bakgrunn-dalen.jpg`**
```
A magical valley with a dirt path, crooked purple and blue trees, big mushrooms, old stone ruins, floating sparkles in the air, afternoon light.
```

**`bakgrunn-skogen.jpg`**
```
A dark spooky but cute forest at dusk: tall twisted trees with purple leaves, lots of white spider webs hanging between the branches, glowing blue mushrooms on the ground, fireflies.
```

**`bakgrunn-edderkopphulen.jpg`**
```
A big clearing deep in the spider forest, used as a boss arena: huge spider web across the back, giant tree roots, white silk everywhere, a mysterious golden glow in the web at the top (where the magic broomstick is hidden), dark purple sky.
```

**`bakgrunn-himmelen.jpg`**
```
Flying high in the sky at great speed: endless blue sky with fluffy white clouds, a few floating rocks, birds far away. Make the left and right edges match so the image can repeat. No ground at the bottom (ignore the line about ground).
```

**`bakgrunn-slottet.jpg`**
```
An enchanted evil castle on a dark mountain at night: tall crooked black towers with purple roofs, glowing purple windows, a full moon, bats far away, purple magic mist around the castle, a drawbridge in front.
```

**`bakgrunn-slottsgang.jpg`**
```
Inside the enchanted castle: a long stone hallway with purple banners, torches with purple flames, suits of armor, spider webs in the corners, a stone floor.
```

**`bakgrunn-tronsalen.jpg`**
```
A huge throne room inside the evil castle: tall stone pillars carved like snakes, purple carpet leading to an empty raised platform at the back (for the throne), stained-glass windows with a snake symbol, purple torches, three empty stone pedestals along the wall.
```

**`bakgrunn-slutten.jpg`**
```
The same castle in the morning after the curse is broken: sunrise, golden light, colorful flags on the towers, the purple mist is gone, flowers and rainbows, happy and bright.
```

---

## Sjekkliste

- [ ] figurark1.jpg – Grr
- [ ] figurark2.jpg – trollmannen + slemme hekser/trollmenn
- [ ] figurark3.jpg – edderkopper + kjempeedderkopp
- [ ] figurark4.jpg – heksa Skarnhild
- [ ] figurark5.jpg – prinsessene + slottsting
- [ ] figurark6.jpg – formel-effekter
- [ ] figurark7.jpg – ting og hindringer
- [ ] 9 bakgrunner: klippen, dalen, skogen, edderkopphulen, himmelen, slottet, slottsgang, tronsalen, slutten
