# Raumplaner – Long video (English only, 16:9, 3:46)

Working title: **Plan your house in 3D – free, in your browser (full walkthrough)**

How we produce it: you generate the voice-over below in ElevenLabs as **one** MP3 (same voice as the short, no break tags). I then cut the video to your audio, exactly as with the short: every chapter starts when its sentence starts.

---

## Timeline (final, cut to the recording)

| Time | Chapter | What you see |
|---|---|---|
| 0:00 | **Intro** – hook | Fast montage: line becomes wall → house rises in 3D → roof flips through shapes → walk through the living room → blueprint |
| 0:16 | **What's in this video** | Chapter list fills in on screen, one line per chapter |
| 0:39 | **1 · Getting started** | Start screen, templates (apartment, family house), "from scratch" |
| 0:54 | **2 · Draw the floor plan** | Rectangle and polygon rooms, snap grid, room names and m², removing a wall between two rooms, wall thickness and ceiling height |
| 1:17 | **3 · Doors & windows** | Placing a door and a window in 3D, window styles (casements, fixed glazing, glazing bars), shutters and blinds; open passage between rooms with round/pointed arch |
| 1:43 | **4 · Levels, stairs & basement** | New upper floor (copy rooms or start empty), the level below shows through, staircase with stairwell opening, basement |
| 2:04 | **5 · Roof & balcony** | Gable, hip, lean-to, flat; pitch, rotate the roof; roofing (tiles, slate, thatch, green roof, solar); attic storey with living space under the slope; balcony gets a glass door automatically; warnings when something doesn't fit |
| 2:35 | **6 · Furnish** | Furniture catalog, move and rotate, floors and wall colours, "hits the roof" warning |
| 2:48 | **7 · Walk through** | Walk mode (W A S D / touch), through door into living room, out onto the balcony |
| 3:02 | **8 · Plot & garden** | Plot size, path to the house, terrace, trees, pond, raised beds, garden shed; day to evening |
| 3:18 | **9 · Take it with you** | Export blueprint, shopping list, save project file, data stays on your device, phone and desktop, English/German |
| 3:30 | **Outro** | Logo, "Free. No sign-up." + link, question for the comments |

---

## Voice-over (paste into ElevenLabs as one block)

```text
You can draw a few lines… and watch them become your house. In 3D. With a roof, furniture, a garden – and a blueprint you can take to your architect.

This is Raumplaner. It's free, it runs right in your browser, and you don't need an account.

In this video I'll show you everything, step by step. How to get started. How to draw your floor plan, and add doors and windows. How to stack levels, with stairs and a basement. How to choose your roof and add a balcony. Then we'll furnish the rooms, walk through the house, design the garden – and finally take the plan with us.

Let's start. When you open Raumplaner, you can pick a template – like an apartment, or a family house – or start from scratch with an empty plan. I'll begin with a template, because it's the fastest way to see what's possible.

Drawing rooms is simple. Drag out a rectangle, and you've got a room. For angled walls, switch to polygon and click corner by corner. Everything snaps to a grid, and every room shows its name and size right away. Two rooms that should be one? Just remove the wall between them. You can also set the wall thickness and the ceiling height.

One click, and the plan stands in 3D. Now add doors and windows – right on the wall, where you want them. Choose single or double casements, fixed glazing or glazing bars, and add roller shutters or blinds. Between two rooms, you can also make an open passage – with a round or a pointed arch. If something doesn't fit, Raumplaner tells you why.

A house rarely has just one floor. Add a level on top: copy the rooms from below, or start empty. The floor below shows through as a guide, so your walls line up. Place a staircase, and the stairwell opening is cut automatically. And if you need a basement, it goes underground.

Now the roof. Gable, hip, lean-to or flat – switch with a click, change the pitch, rotate the ridge. Pick tiles, slate, thatch, a green roof, or solar panels. You can even live under the roof: in an attic storey, the sloped ceiling is part of the room. Add a balcony, and it gets a glass door automatically, so you can actually step outside. And if a balcony or a wardrobe doesn't fit under the slope, you'll see a warning – before it becomes a problem.

Time to furnish. Open the catalog, drop in a sofa, a table, a bed. Move them, rotate them, and see right away if everything fits. Pick floors and wall colours for every room.

Then step inside. In walk mode, you move through your home at eye level – through the hallway, into the living room, out onto the balcony. You'll get a feel for the space long before the first stone is laid.

Outside, design your plot. Set its size, lay a path to the front door, add a terrace, trees, a pond, raised beds, or a garden shed. And see it all in daylight… and in the evening.

When you're happy, export a blueprint with all dimensions, get a shopping list for your furniture, and save your project as a file. Your plans stay on your device. It works on your computer, your tablet and your phone.

That's Raumplaner. Free, no sign-up – the link is in the description. And tell me in the comments: what should I build next?
```

Recorded: 3:41 of speech (ElevenLabs), video 3:46.

Production: `node render.mjs long --lang en` → `python3 audio/score_long.py audio/long out/long-cues.json` → `./mix-long.sh`.

---

## YouTube description (chapter times are final)

```text
Plan your house in 3D – right in your browser. Draw your floor plan, add doors, windows and stairs, choose your roof, furnish every room, walk through your home and design the garden. Free, no sign-up.

▶ Try it: https://designstraub.github.io/raumplaner/

Chapters
0:00 Intro
0:16 What's in this video
0:39 Getting started
0:54 Draw the floor plan
1:17 Doors & windows
1:43 Levels, stairs & basement
2:04 Roof & balcony
2:35 Furnish
2:48 Walk through
3:02 Plot & garden
3:18 Take it with you
3:30 Outro

Raumplaner is a planning sketch tool, not for permit applications.
A project by OneHumanity Labs.

#homedesign #floorplan #3dhouseplan #architecture #interiordesign
```
