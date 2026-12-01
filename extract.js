import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

/**
 * Fetches notebook listings from NotebookSpec, extracts their data, and
 * merges the results into data.json by notebook ID.
 * TODO: Edit sourceUrl for extracting from different pages.
 */
const sourceUrl = "https://notebookspec.com/notebook/search?page=1";
const outputUrl = new URL("./data.json", import.meta.url);

function decodeHtml(value) {
  const namedEntities = {
    amp: "&",
    apos: "'",
    gt: ">",
    lt: "<",
    nbsp: " ",
    quot: '"',
  };

  return value.replace(
    /&(#(?:x[0-9a-f]+|\d+)|[a-z]+);/gi,
    (entity, code) => {
      if (code[0] !== "#") {
        return namedEntities[code.toLowerCase()] ?? entity;
      }

      const hexadecimal = code[1].toLowerCase() === "x";
      const value = Number.parseInt(code.slice(hexadecimal ? 2 : 1), hexadecimal ? 16 : 10);
      return Number.isNaN(value) ? entity : String.fromCodePoint(value);
    },
  );
}

function textContent(value) {
  return decodeHtml(value.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts notebooks from the search page HTML.
 *
 * Each specification appears in the order CPU, GPU, RAM, storage, and screen
 * size. The result is keyed by a generated ID so repeated runs can update
 * existing notebook records.
 *
 * @param {string} html - Raw HTML from the notebook search page.
 * @returns {Record<string, {
 *   id: string,
 *   name: string,
 *   image: string,
 *   cpu: string,
 *   gpu: string,
 *   ram: string,
 *   storage: string,
 *   size: string,
 *   price: number
 * }>} Notebook records keyed by ID.
 * @throws {Error} When no products are found or a product is incomplete.
 */
export function extractNotebooks(html) {
  const productBlocks = html
    .split(/<li class="search-result-item"/i)
    .slice(1);

  const notebooks = productBlocks.map((block) => {
    const name = block.match(/<div class="title">\s*([\s\S]*?)\s*<\/div>/i)?.[1];
    const image = block.match(
      /<div class="photo[^"]*"[\s\S]*?<img[^>]*\ssrc="([^"]+)"/i,
    )?.[1];
    const infoList = block.match(/<ul class="info-list">([\s\S]*?)<\/ul>/i)?.[1];
    const price = block.match(/<div class="price">[\s\S]*?<span>([\d,]+)<\/span>/i)?.[1];
    const specs = infoList
      ? [...infoList.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((match) =>
          textContent(match[1]),
        )
      : [];

    if (!name || !image || specs.length < 5 || !price) {
      throw new Error("Notebook page format changed; unable to extract a complete product.");
    }
    const id = name ? textContent(name).toLowerCase().replace(/\s+/g, "-") : "0";

    return {
      id,
      name: textContent(name),
      image: new URL(decodeHtml(image), sourceUrl).href,
      cpu: specs[0],
      gpu: specs[1],
      ram: specs[2],
      storage: specs[3],
      size: specs[4],
      price: Number(price.replaceAll(",", "")),
    };
  });

  if (notebooks.length === 0) {
    throw new Error("No notebooks were found on the requested page.");
  }

  const notebookDict = {};
  for (const notebook of notebooks) {
    notebookDict[notebook.id] = notebook;
  }

  return notebookDict;
}

async function main() {
  const response = await fetch(sourceUrl, {
    headers: {
      "user-agent": "Mozilla/5.0 (compatible; NotebookDataExtractor/1.0)",
    },
  });

  if (!response.ok) {
    throw new Error(`Request failed with HTTP ${response.status} ${response.statusText}`);
  }

  const notebooks = extractNotebooks(await response.text());

  // Keep records already extracted on previous runs.
  let existingData = {};
  try {
    const data = await readFile(outputUrl, "utf8");
    existingData = JSON.parse(data);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }

  const mergedData = { ...existingData, ...notebooks };

  await writeFile(outputUrl, `${JSON.stringify(mergedData, null, 2)}\n`, "utf8");

  console.log(
    `Extracted ${Object.keys(notebooks).length} notebooks; ` +
    `${Object.keys(mergedData).length} total records in ${fileURLToPath(outputUrl)}`,
  );
}

const isMain = process.argv[1] &&
  fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase();

if (isMain) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
