# PT ALISH – FITNESS JOURNAL: how to add an article

The journal is plain HTML, with no build step. GitHub Pages serves it at https://ptalsh.dk/journal/.

1. Copy the folder `journal/article-template/` and rename the copy to a short, lowercase slug with hyphens, for example `journal/how-much-protein-do-you-need/`. The slug becomes the article's web address.
2. In the new `index.html`:
   - Set `data-slug="..."` on the `<body>` tag to the new slug.
   - Update `<title>`, `<meta name="description">`, `canonical`, the `og:` tags and the JSON-LD block.
   - Remove the `<meta name="robots" content="noindex">` line.
   - Write the article inside `<article class="prose">`. The comment at the top lists the building blocks: Myth vs Fact, practical example box, key takeaways box, figures and the video embed.
   - Add your references as a numbered list, and only use real sources you have checked (WHO, NHS, ACSM, PubMed).
3. Add a cover image to `journal/img/` (an SVG, or a JPG/WebP under about 200 KB, 1600×900).
4. Open `journal/posts.js`. Find the article's line under "Coming soon", or add a new one, then fill in `slug`, `excerpt`, `cover`, `date`, `minutes` and `published: true`. Put the newest article at the top. To make an article the featured one, set `featured: true` on it and remove it from the old one.
5. Add the address to `/sitemap.xml`.

## Videos

Paste this where the video should appear:

    <div class="video" data-youtube="VIDEO_ID" data-title="Short description"></div>

The video only loads when a visitor presses play, using youtube-nocookie. For a video file in the repository, use `data-src="../video/file.mp4"` instead.
