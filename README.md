# Imageland
*Maps out of visual data*

Imageland turns your images into a fantasy map. Each image becomes a settlement on a algorithmically generated island, and what is in the photo decides how that place looks and what it is called.

![Example map made with Imageland](public/map.png)


**[Try it here](https://natufiano.github.io/imageland/)**

Your photos are analysed in your browser and are never uploaded.

## How to use it

1. Click **Add images** or **Add folder** and pick some photos.
2. Wait while the images are read. The first time takes longer, because the detection model has to load.
3. Explore the map. Point at a settlement in the sidebar to find it on the island, or remove it.
4. Click **Generate new land** for a different island with the same images.
5. Save the result with **Export SVG** or **Export PDF** (A4 landscape).

## How an image becomes a place

Two things are read from each photo: the objects in it and its average colours.

| In the photo | On the map |
| --- | --- |
| Main object detected | The building |
| Average hue | The colour of the building and its land |
| Average brightness | The biome |
| Object, colour and file name | The name of the settlement |

**Buildings**

- **People** become a city.
- **Animals, plants and food** become a tower. Animals get the shortest and food the tallest.
- **Any other object** becomes a church.
- If nothing is detected, the image counts as a plant.

**Biomes**

- **Dark** images become forests.
- **Medium** images become grassy plains.
- **Bright** images become deserts.

**The island**

- The coastline is random, and gets more detailed the more images you add.
- Each settlement owns the land that is closer to it than to any other (a Voronoi diagram).
- Roads link each settlement to the nearest one not yet visited, unless the road would cross the sea.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/natufiano/imageland.git
cd imageland
npm install
npm run dev
```

Then open the address shown in the terminal. `npm run build` creates the final site in `dist`.

## Where things are

| File | What it does |
| --- | --- |
| `src/main.js` | Puts everything together: buttons, sidebar and drawing the map |
| `src/detection.js` | Detects objects and measures colours |
| `src/functions.js` | Island shape, territories and geometry |
| `src/biomes.js` | Forests, plains, deserts and sea |
| `src/settlements.js` | Cities, towers and churches |
| `src/roads.js` | Roads |
| `src/labels.js` | Names of the settlements (generative grammars) and the map |
| `src/placement.js` | Keeps the names from overlapping |
| `src/compass.js` | The compass |
| `src/export.js` | SVG and PDF files |

## Made with

- [p5.js](https://p5js.org) for drawing
- [ml5.js](https://ml5js.org) and its COCO-SSD model for object detection
- [jsPDF](https://github.com/parallax/jsPDF) and [svg2pdf.js](https://github.com/yWorks/svg2pdf.js) for the PDF export
- [Vite](https://vite.dev) for building the site
- [Alegreya](https://fonts.google.com/specimen/Alegreya) for the lettering
