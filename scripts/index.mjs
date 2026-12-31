import { parquetMetadataAsync } from "hyparquet";
import fs from "node:fs";
export const base =
  "https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/";
export const prefix = "release/2026-12-16.0/theme=buildings/type=building/";
export function source({ url, byteLength }) {
  return {
    byteLength,
    async slice(i, j) {
      for (let t = 0; t < 4; t++)
        try {
          let r = await fetch(url, {
            headers: { Range: "bytes=" + i + "-" + (j - 1) },
            signal: AbortSignal.timeout(60000),
          });
          if (r.status === 206) return await r.arrayBuffer();
        } catch {}
      throw Error(url);
    },
  };
}
if (import.meta.main) {
  let xml = await (await fetch(base + "?list-type=2&prefix=" + prefix)).text();
  let files = Array.from(
    xml.matchAll(/<Key>(.*?)<\/Key>.*?<Size>(\d+)<\/Size>/gs),
    (m) => ({ url: base + m[1], byteLength: +m[2] }),
  );
  console.log(files.length);
  let matches = [];
  async function scan(f) {
    let meta = await parquetMetadataAsync(source(f), {
      initialFetchSize: 95000,
    });
    let box = JSON.parse(
      meta.key_value_metadata.find((x) => x.key === "geo").value,
    ).columns.geometry.bbox;
    if (
      box[0] < 72.5366 &&
      box[2] > 72.5326 &&
      box[1] < 23.0923 &&
      box[3] > 23.0883
    ) {
      console.log(f.url.slice(116, 128), box);
      matches.push(f);
      fs.writeFileSync("matches.tmp", JSON.stringify(matches));
    }
  }
  await scan(files.shift());
  await Promise.all(
    Array.from({ length: 9 }, async () => {
      while (files.length) await scan(files.shift());
    }),
  );
}
