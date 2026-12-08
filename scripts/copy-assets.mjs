import { copyFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const src = path.resolve("nodes/ShortConvos/shortconvos.svg");
const dstDir = path.resolve("dist/nodes/ShortConvos");
mkdirSync(dstDir, { recursive: true });
copyFileSync(src, path.join(dstDir, "shortconvos.svg"));
