const Image = require("@11ty/eleventy-img");

async function imageShortcode(src, alt, sizes = "100vw", className = null) {
  const path = require("path");
  const extension = path.extname(src).toLowerCase();
  
  // For GIFs, preserve the format to keep animation
  let formats = ["webp", "jpeg"];
  let sharpOptions = {};
  if (extension === ".gif") {
    formats = ["gif", "webp"];
    // Keep every frame instead of collapsing to the first one
    sharpOptions = { animated: true };
  }

  // For images in src/assets/images
  let metadata = await Image(src, {
    widths: [600, 1200, 1800, 2400],
    formats: formats,
    outputDir: "./_site/img/",
    urlPath: "/img/",
    sharpOptions: sharpOptions,
    filenameFormat: function (id, src, width, format, options) {
      const extension = path.extname(src);
      const name = path.basename(src, extension);
      return `${name}-${width}w.${format}`;
    }
  });

  let imageAttributes = {
    alt,
    sizes,
    loading: "lazy",
    decoding: "async",
  };

  if (className) {
    imageAttributes.class = className;
  }

  return Image.generateHTML(metadata, imageAttributes);
}

// Same photo in two versions: the light one by default, and a copy whose
// backdrop matches the dark-mode page (same name with "-dark"), swapped in
// by the browser when the system is in dark mode.
async function themedImageShortcode(src, alt, sizes = "100vw") {
  const darkSrc = src.replace(/(\.[a-z]+)$/i, "-dark$1");
  const options = {
    widths: [600, 1200, 1800, 2400],
    formats: ["webp", "jpeg"],
    outputDir: "./_site/img/",
    urlPath: "/img/",
    filenameFormat: function (id, src, width, format) {
      const name = path.basename(src, path.extname(src));
      return `${name}-${width}w.${format}`;
    }
  };
  const [light, dark] = await Promise.all([Image(src, options), Image(darkSrc, options)]);
  const srcset = (entries) => entries.map((e) => e.srcset).join(", ");
  const fallback = light.jpeg[light.jpeg.length - 1];
  return `<picture>`
    + `<source type="image/webp" media="(prefers-color-scheme: dark)" srcset="${srcset(dark.webp)}" sizes="${sizes}">`
    + `<source type="image/jpeg" media="(prefers-color-scheme: dark)" srcset="${srcset(dark.jpeg)}" sizes="${sizes}">`
    + `<source type="image/webp" srcset="${srcset(light.webp)}" sizes="${sizes}">`
    + `<img src="${fallback.url}" srcset="${srcset(light.jpeg)}" sizes="${sizes}" width="${fallback.width}" height="${fallback.height}" alt="${alt}" loading="lazy" decoding="async">`
    + `</picture>`;
}

const path = require("path");

module.exports = function (eleventyConfig) {
  // Pass through fonts and favicon (but not images - they'll be processed)
  eleventyConfig.addPassthroughCopy("src/assets/fonts");
  eleventyConfig.addPassthroughCopy("src/assets/favicon.png");
  eleventyConfig.addPassthroughCopy("src/assets/og-image.jpg");
  eleventyConfig.addPassthroughCopy("src/CNAME");
  // Postage table shared with the checkout function (see src/_data/shipping.js)
  eleventyConfig.addWatchTarget("./checkout/shipping.mjs");
  eleventyConfig.addPassthroughCopy("src/assets/images/**/*.mp4");
  eleventyConfig.addPassthroughCopy({
    "src/assets/images/transcript-magazine-black.svg": "assets/images/transcript-magazine-black.svg"
  });
  
  // Add image shortcode
  eleventyConfig.addNunjucksAsyncShortcode("image", imageShortcode);
  eleventyConfig.addNunjucksAsyncShortcode("themedImage", themedImageShortcode);

  // Euro cents to a price: 475 → "€4.75", 1400 → "€14"
  eleventyConfig.addFilter("euro", (cents) =>
    "€" + (cents % 100 ? (cents / 100).toFixed(2) : String(cents / 100)));
  eleventyConfig.addLiquidShortcode("image", imageShortcode);
  eleventyConfig.addJavaScriptFunction("image", imageShortcode);
  
  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data"
    },
    templateFormats: ["md", "njk", "html"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk"
  };
};
