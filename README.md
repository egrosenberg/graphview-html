# GV2HTML
This is a small node js tool to turn GraphViz .gv files into HTML files and JSON data. This tool is currently only built on my personal requirements for conversion and not the GraphViz docs.

If you have any important missing pieces of functionality, feel free to open an issue.

## USAGE:

This script has no dependencies other than nodejs.

To convert a file simply run

```bash
node parse-gv.mjs file-to-convert.gv
```

This should create two files in the `/out` directory, `digraph.html` and `digraph.json`. The HTML file relies on css and js scripts stored in the root of the directory and references them statically. If you need to move a generated HTML file you will need to either move/re-link the css and js files or manually paste their contents into embedded style/script tags.