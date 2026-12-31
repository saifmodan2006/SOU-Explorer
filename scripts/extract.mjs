import fs from "node:fs";
import { parquetMetadataAsync, parquetReadObjects } from "hyparquet";
import { compressors } from "hyparquet-compressors";
import { source } from "./index.mjs";
let out = [];
for (let f of JSON.parse(
  fs.readFileSync(process.argv[2] || "data/partitions.json"),
)) {
  let file = source(f),
    metadata = await parquetMetadataAsync(file),
    rowStart = 0;
  for (let group of metadata.row_groups) {
    let rowEnd = rowStart + Number(group.num_rows);
    let box = Object.fromEntries(
      group.columns
        .map((c) => c.meta_data)
        .filter((c) => c.path_in_schema[0] === "bbox")
        .map((c) => [c.path_in_schema[1], c.statistics]),
    );
    function intersects(a, b, c, d) {
      return a < 72.5366 && b > 72.5326 && c < 23.0923 && d > 23.0883;
    }
    if (
      intersects(
        box.xmin.min_value,
        box.xmax.max_value,
        box.ymin.min_value,
        box.ymax.max_value,
      )
    ) {
      console.log(f.url.slice(-71), rowStart, rowEnd);
      let rows = await parquetReadObjects({
        file,
        metadata,
        rowStart,
        rowEnd,
        compressors,
        columns: ["id", "geometry", "bbox", "height", "names", "sources"],
      });
      for (let { id, geometry, bbox: b, height, names, sources } of rows)
        if (intersects(b.xmin, b.xmax, b.ymin, b.ymax))
          out.push({
            id,
            geometry,
            height,
            name: names?.primary,
            dataset: sources?.[0]?.dataset,
          });
    }
    rowStart = rowEnd;
  }
}
if (!out.length) throw Error("Empty extract");
console.log(out.length, "area buildings");
fs.writeFileSync("data/buildings.json", JSON.stringify(out));
