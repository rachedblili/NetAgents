const pluginRss = require("@11ty/eleventy-plugin-rss");

module.exports = function (eleventyConfig) {
  eleventyConfig.addPlugin(pluginRss);

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy("src/robots.txt");

  eleventyConfig.addFilter("readableDate", (dateObj) => {
    return new Date(dateObj).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  });

  eleventyConfig.addFilter("shortDate", (dateStr) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
    });
  });

  eleventyConfig.addFilter("latestVerified", (items) =>
    items.reduce((max, i) => (i.dateVerified > max ? i.dateVerified : max), items[0].dateVerified)
  );

  eleventyConfig.addFilter("forSection", (items, section) =>
    items.filter((i) => i.section === section)
  );

  // Strips parenthetical asides from an entry name for compact lists:
  // "AVA (Autonomous Virtual Assist)" -> "AVA".
  eleventyConfig.addFilter("shortName", (name) => String(name).replace(/\s*\([^)]*\)\s*/g, " ").trim());

  // Estimated reading time in minutes for a page, from its source file.
  eleventyConfig.addFilter("readingTime", (inputPath) => {
    const src = require("fs").readFileSync(inputPath, "utf8").replace(/^---[\s\S]*?---/, "");
    const words = src.replace(/<[^>]*>/g, " ").replace(/{[%{#][\s\S]*?[%}#]}/g, " ").split(/\s+/).filter(Boolean).length;
    return Math.max(2, Math.round(words / 230));
  });

  eleventyConfig.addCollection("articles", (collectionApi) => {
    return collectionApi.getFilteredByGlob("src/articles/*.njk").sort((a, b) => b.date - a.date);
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data",
    },
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
  };
};
