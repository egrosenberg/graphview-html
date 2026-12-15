import { existsSync, mkdirSync, readFile, writeFile } from "fs";
import { join } from "path";

/**
 * @typedef GraphNode
 * @prop {string} id
 * @prop {string} colorHex
 * @prop {string} fillStyle
 * @prop {string} shape
 * @prop {string} fontName
 * @prop {number} fontSize
 * @prop {string} vis
 * @prop {number} penWidth
 * @prop {number} labelPosition-
 * @prop {number} x
 * @prop {number} y
 * @prop {number} width
 * @prop {number} height
 * @prop {string} label
 */

/**
 * @typedef GraphEdge
 * @prop {string} id
 * @prop {string} startNode
 * @prop {string} endNode
 * @prop {number} weight
 * @prop {number} penWidth
 * @prop {string} colorHex
 * @prop {string} lineStyle
 * @prop {string} vis
 */

/**
 * @typedef Digraph
 * @prop {GraphNode} baseNodeStyle
 * @prop {GraphEdge} baseEdgeStyle
 * @prop {GraphNode[]} nodes
 * @prop {GraphEdge[]} edges
 */

const OUT_DIR = "out";

const base_node_style_regex = /(?<! )node \[(.|\n)*?\]/;
const base_edge_style_regex = /(?<! )edge \[(.|\n)*?\]/;

const node_regex = /(?<! )"[^"]+" \[(.|\n)[^\]]*\]/gm;
const id_regex = /(?<=").*(?=")/;
const edge_parents_regex = /(?<=")[^"]+?(?=" ->)|(?<=-> ")[^"]+?(?=")/g;

const edge_regex = /(?<! )"[^"]+" -> "[^"]+" \[(.|\n)[^\]]*\]/gm;

const node_style_props = [
  ["colorHex", "--g-node-color"],
  ["penWidth", "--g-border-width"],
  ["x", "--g-node-pos-x"],
  ["y", "--g-node-pos-y"],
  ["width", "--g-node-width"],
  ["height", "--g-node-height"],
  ["fontSize", "--g-font-size"],
];

/**
 * Generates a regex object to get a property by name
 * @param {string} propName name of prop on node
 * @returns {RegExp}
 */
const getPropertyRegex = (propName) =>
  new RegExp(`(?<=${propName} = ").+?(?=")`);

/**
 * Gets the raw text value of a prop of a node
 * @param {string} raw raw text of full node
 * @param {string} propName name of prop on node
 * @returns {string | null | undefined}
 */
const getRawProperty = (raw, propName) =>
  getPropertyRegex(propName).exec(raw)?.[0];

let nodeIdx = 0;

/**
 * Converts raw text for node into GraphNode object
 * @param {string} nodeText raw text for node (from gv)
 * @returns {GraphNode}
 */
const processNode = (nodeText) => {
  const id = id_regex.exec(nodeText)?.[0] ?? `NU_${++nodeIdx}`;

  const posRaw = getRawProperty(nodeText, "pos")?.slice(0, -1);
  const posSplit = posRaw?.split(",") ?? [0, 0];
  const x = Number(posSplit[0]);
  const y = Number(posSplit[1]);
  const colorHex = getRawProperty(nodeText, "fillcolor");
  const fillStyle = getRawProperty(nodeText, "style");
  const shape = getRawProperty(nodeText, "shape") ?? "ellipse";
  const fontName = getRawProperty(nodeText, "fontname");
  const fontSize = Number(getRawProperty(nodeText, "fonstsize") ?? 9);
  const vis = getRawProperty(nodeText, "_vis_");
  const penWidth = Number(getRawProperty(nodeText, "penwidth") ?? 1);
  const labelPosition = Number(getRawProperty(nodeText, "label.position") ?? 0);
  const width = Number(getRawProperty(nodeText, "width") ?? 0);
  const height = Number(getRawProperty(nodeText, "width") ?? 0);
  const label = getRawProperty(nodeText, "xlabel");

  return {
    id,
    x,
    y,
    colorHex,
    fillStyle,
    shape,
    fontName,
    fontSize,
    vis,
    penWidth,
    labelPosition,
    width,
    height,
    label,
  };
};

/**
 * Gets base node props from gv full file text
 * @param {string} raw raw text of gv file
 * @returns {GraphNode}
 */
const getBaseNodeStyle = (raw) => {
  const baseNodeRaw = base_node_style_regex.exec(raw)?.[0];
  if (!baseNodeRaw) throw new Error("Unable to find base node style");

  const baseNode = processNode(baseNodeRaw);
  delete baseNode?.id;
  return baseNode;
};

let edgeIdx = 0;

/**
 * Converts raw graphviz string for edge into GraphEdge object
 * @param {string} edgeText raw text string for edge (from gv)
 * @returns {GraphEdge}
 */
const processEdge = (edgeText) => {
  const id = getRawProperty(edgeText, "id") ?? "E_u" + edgeIdx++;

  const weight = Number(getRawProperty(edgeText, "weight") ?? 1);
  const penWidth = Number(getRawProperty(edgeText, "penWidth") ?? 1);
  const colorHex = getRawProperty(edgeText, '"color"');
  const lineStyle = getRawProperty(edgeText, '"style"');
  const vis = getRawProperty(edgeText, "_vis_");

  const [startNode, endNode] = edgeText.match(edge_parents_regex) ?? [];
  if (!(startNode && endNode) && !getRawProperty(edgeText, "class")) {
    throw new Error("Unable to find parent for edge " + edgeText);
  }

  return { id, weight, penWidth, colorHex, lineStyle, vis, startNode, endNode };
};

/**
 * Gets base edge props from gv full file text
 * @param {string} raw raw text of gv file
 * @returns {GraphEdge}
 */
const getBaseEdgeStyle = (raw) => {
  const baseEdgeRaw = base_edge_style_regex.exec(raw)?.[0];
  if (!baseEdgeRaw) throw new Error("Unable to find base edge style");

  const baseEdge = processEdge(baseEdgeRaw);
  delete baseEdge?.id;
  return baseEdge;
};

/**
 * Processes the entire raw text contents of a gv file and
 *  returns a Digraph object containing base styles and nodes
 * @param {string} raw text from file
 * @returns {Digraph}
 */
const processGV = (raw) => {
  try {
    const baseNodeStyle = getBaseNodeStyle(raw);
    const baseEdgeStyle = getBaseEdgeStyle(raw);

    const nodesRaw = raw.match(node_regex) ?? [];
    const nodes = nodesRaw
      .map((rawText) => processNode(rawText))
      .sort((a, b) => a.label.localeCompare(b.label));

    const edgesRaw = raw.match(edge_regex) ?? [];
    const edges = edgesRaw.map((rawText) => processEdge(rawText));

    return { baseNodeStyle, baseEdgeStyle, nodes, edges };
  } catch (err) {
    console.error(
      `An error occurred while trying to parse the file '${err.message}'`,
    );
    return null;
  }
};

async function parseFile(fpath) {
  const contents = await new Promise((resolve, reject) =>
    readFile(fpath, (err, data) => {
      if (err) reject(err.message);
      resolve(data.toString());
    }),
  );

  const digraph = processGV(contents);

  return digraph;
}

/**
 * Generates html string for a given graph node
 * @param {GraphNode} node
 * @returns {string} html element for node
 */
function buildNode(node) {
  let style = "";
  for (const [key, styleProp] of node_style_props) {
    if (node[key]) {
      style += `${styleProp}: ${node[key]};`;
    }
  }

  return `<div class="g-node" style="${style}"  data-label="${node.label}">${node.label}</div>`;
}

/**
 * Generates html string for a given graph edge
 * @param {GraphEdge} edge
 * @param {GraphNode[]} nodes
 * @returns {string} html element for edge
 */
function buildEdge(edge, nodes) {
  let style = "";

  const startNode = nodes.find((node) => node.id === edge.startNode);
  const endNode = nodes.find((node) => node.id === edge.endNode);

  const startNodes = nodes.filter((node) => node.id === edge.startNode);
  const endNodes = nodes.filter((node) => node.id === edge.endNode);

  if (startNodes.length > 1)
    throw new Error("found multiple nodes with id ", edge.startNode);
  if (endNodes.length > 1)
    throw new Error("found multiple nodes with id ", edge.endNode);

  if (!(startNode && endNode)) {
    throw new Error("Unable to find start/end nodes for edge " + edge.id);
  }

  const x1 = startNode.x;
  const x2 = endNode.x;
  const y1 = startNode.y;
  const y2 = endNode.y;

  const opposite = y2 - y1;
  const adjacent = x2 - x1;
  const hypotenuse = Math.hypot(opposite, adjacent);

  const angle = Math.atan2(y1 - y2, x2 - x1);

  style += `--g-edge-angle: ${angle}rad;`;
  style += `--g-edge-start-x: ${x1};`;
  style += `--g-edge-start-y: ${y1};`;
  style += `--g-edge-border-width: ${edge.weight * 2}px;`;
  style += `--g-edge-length: ${hypotenuse};`;
  style += edge.lineStyle ? `--g-edge-border-style: ${edge.lineStyle};` : "";
  style += edge.colorHex ? `--g-edge-color: ${edge.colorHex};` : "";

  return `<div class="g-edge" style="${style}"><div class="g-edge-arrow"></div></div>`;
}

/**
 *
 * @param {Digraph} graph
 */
function buildHTML(graph) {
  const { baseNodeStyle, baseEdgeStyle } = graph;

  const begin = "<!DOCTYPE html><html>";
  const end = "</html>";
  const head = '<head><link rel="stylesheet" href="../style.css"> </head>';
  let body = "";
  let nodes = "";
  let bodyStyle = "";

  bodyStyle += `--g-node-width: ${baseNodeStyle.width};`;
  bodyStyle += `--g-node-height: ${baseNodeStyle.height};`;
  bodyStyle += `--g-node-color: ${baseNodeStyle.colorHex};`;
  bodyStyle += `--g-node-border-width: ${baseNodeStyle.penWidth};`;
  bodyStyle += `--g-font-size: ${baseNodeStyle.fontSize};`;

  bodyStyle += `--g-edge-color: ${baseEdgeStyle.colorHex};`;
  bodyStyle += `--g-edge-border-width: ${baseEdgeStyle.weight};`;

  const bodyHead = `<body style="${bodyStyle}">`;

  const vgCanvasWrapperStart = '<div class="vg"><div class="g-canvas">';
  const vgCanvasWrapperEnd = "</div></div>";

  for (const node of graph.nodes) {
    nodes += buildNode(node);
  }

  for (const edge of graph.edges) {
    nodes += buildEdge(edge, graph.nodes);
  }

  body = vgCanvasWrapperStart + nodes + vgCanvasWrapperEnd;
  body += '<script src="../digraph.js"></script>';

  return begin + head + bodyHead + body + "</body>" + end;
}

async function exportFile(path, text) {
  if (!existsSync(OUT_DIR)) {
    mkdirSync(OUT_DIR);
  }
  console.log(join(OUT_DIR, path));
  return new Promise((resolve, reject) => {
    writeFile(join(OUT_DIR, path), text, (err) => {
      if (err) reject(err.message);
      resolve(true);
    });
  });
}

// eslint-disable-next-line no-undef
const inputFile = process.argv.slice(2)[0];
if (!inputFile) {
  throw new Error("Usage: 'node parse-gv.mjs <file-path>'");
}

const digraph = await parseFile(inputFile);
exportFile("digraph.json", JSON.stringify(digraph, null, 2));
exportFile("digraph.html", buildHTML(digraph));
