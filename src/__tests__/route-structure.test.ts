import fs from "fs";
import path from "path";

// Expo Router trata `x.tsx` ao lado de uma pasta `x/` como layout das telas da
// pasta. Sem <Slot/>, essas telas nunca aparecem (só na build de release o erro
// é silencioso: "+ Nova rotina" mostrava a própria lista). Use `x/index.tsx`.
function findShadowedRoutes(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const folders = new Set(entries.filter((e) => e.isDirectory()).map((e) => e.name));
  return [
    ...entries
      .filter((e) => e.isFile() && folders.has(e.name.replace(/\.(tsx?|jsx?)$/, "")))
      .map((e) => path.join(dir, e.name)),
    ...[...folders].flatMap((name) => findShadowedRoutes(path.join(dir, name))),
  ];
}

test("no route file sits next to a folder with the same name", () => {
  expect(findShadowedRoutes(path.join(__dirname, "../app"))).toEqual([]);
});
