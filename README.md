<div align="center">
  <a href="https://eyalrr.github.io/eyalRR/"><picture>
    <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="assets/sea-dark-still.webp">
    <source media="(prefers-reduced-motion: reduce)" srcset="assets/sea-light-still.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/sea-dark.webp">
    <img src="assets/sea-light.webp" width="100%" align="top" alt="Eyal Rabinovich. Image processing and web development. Ripples cross a calm lake towards the mountains.">
  </picture></a>
  <a href="https://github.com/eyalRR/simple-xylophone-web"><picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/bar-1-still.webp"><img src="assets/bar-1.webp" width="14.28%" align="top" alt="Nature Sounds"></picture></a><a href="https://github.com/eyalRR/Dani-Cohen-FInancial-Bot"><picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/bar-2-still.webp"><img src="assets/bar-2.webp" width="14.28%" align="top" alt="Market Bot"></picture></a><a href="https://github.com/eyalRR/ai-model-registry"><picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/bar-3-still.webp"><img src="assets/bar-3.webp" width="14.28%" align="top" alt="Model Registry"></picture></a><a href="https://github.com/eyalRR/dividend-analyzer"><picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/bar-4-still.webp"><img src="assets/bar-4.webp" width="14.28%" align="top" alt="Dividends"></picture></a><a href="https://github.com/eyalRR/Falafel"><picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/bar-5-still.webp"><img src="assets/bar-5.webp" width="14.28%" align="top" alt="Falafel 3D"></picture></a><a href="https://github.com/eyalRR/genai-course"><picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/bar-6-still.webp"><img src="assets/bar-6.webp" width="14.28%" align="top" alt="GenAI Course"></picture></a><a href="https://github.com/eyalRR/genai-course-landing-page"><picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/bar-7-still.webp"><img src="assets/bar-7.webp" width="14.28%" align="top" alt="Course Site"></picture></a>
</div>

I build things that run in the browser, tools that read the markets, and a course that teaches people to make their own AI tools. Each bar above opens a project, and together they are an instrument.

**[Play it in the browser](https://eyalrr.github.io/eyalRR/)**

## Projects

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://github.com/eyalRR/simple-xylophone-web"><img src="assets/nature-sounds.webp" alt="A 3D xylophone in front of a painted bamboo valley"></a>
      <br><b><a href="https://github.com/eyalRR/simple-xylophone-web">Nature Sounds</a></b>
      <br>A 3D xylophone and metallophone with holiday songs, recording, and four painted landscapes.
    </td>
    <td width="50%" valign="top">
      <a href="https://eyalrr.github.io/Falafel/"><img src="assets/falafel.webp" alt="A running falafel ball with a pita hat, on a desert path at Masada"></a>
      <br><b><a href="https://github.com/eyalRR/Falafel">Falafel 3D</a></b>
      <br>An adventure game through Jaffa, the Kinneret, Masada and the Kotel. <a href="https://eyalrr.github.io/Falafel/">Play it in the browser</a>.
    </td>
  </tr>
</table>

**Markets**

- [Dividend Analyzer](https://github.com/eyalRR/dividend-analyzer) scores dividend stocks with seven algorithms, from the terminal, a Telegram bot or Excel.
- [Market Bot](https://github.com/eyalRR/Dani-Cohen-FInancial-Bot) analyzes the S&P 500 and NASDAQ-100 and posts charts with AI commentary, in Hebrew.

**AI**

- [GenAI Course](https://github.com/eyalRR/genai-course) goes from first steps in Python to working with image, audio and video models.
- [Course Site](https://github.com/eyalRR/genai-course-landing-page) is the bilingual landing page for the course, built with Next.js.
- [Model Registry](https://github.com/eyalRR/ai-model-registry) lets you change a model ID once and have every running Python and Node app pick it up.

<details>
<summary>How it is made</summary>
<br>

The lake, the mountains and the wooden bars are one [fragment shader](docs/world.js), traced per pixel with no 3D models or libraries. When a bar is struck, a ring of waves leaves it at a wavelength set by its note, and the rings interfere. A uniform bar's pitch goes as one over its length squared, so the seven lengths play a major scale. Each bar is pinned at the points that stay still when it rings. The [sound](docs/sound.js) is synthesised from the bar's own overtones. The header on this page is [rendered](scripts/render.cjs) from the same code.

</details>
