import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const manifestPath = resolve('android/app/src/main/AndroidManifest.xml');
const packageNames = [
  'com.dts.freefireth',
  'com.dts.freefiremax',
  'com.tencent.ig',
  'com.activision.callofduty.shooter',
  'com.epicgames.fortnite',
  'com.ea.gp.apexlegendsmobilefps',
  'com.pubg.newstate',
  'com.activision.warzone',
  'com.garena.deltaforce',
];

const manifest = await readFile(manifestPath, 'utf8');
const queryTags = packageNames.map((name) => `        <package android:name="${name}" />`);
const queriesMatch = manifest.match(/<queries\b[^>]*>[\s\S]*?<\/queries>/);

if (queriesMatch) {
  const existingPackages = new Set(
    [...queriesMatch[0].matchAll(/<package\b[^>]*android:name="([^"]+)"/g)].map((match) => match[1])
  );
  const missingTags = packageNames
    .filter((name) => !existingPackages.has(name))
    .map((name) => `        <package android:name="${name}" />`)
    .join('\n');

  if (missingTags) {
    const updatedQueries = queriesMatch[0].replace(
      /<\/queries>/,
      `${missingTags}\n    </queries>`
    );
    await writeFile(manifestPath, manifest.replace(queriesMatch[0], updatedQueries));
  }
} else {
  const manifestTag = /<manifest\b[^>]*>/;
  if (!manifestTag.test(manifest)) {
    throw new Error(`Could not find the manifest root element in ${manifestPath}`);
  }

  const updatedManifest = manifest.replace(
    manifestTag,
    (tag) => `${tag}\n    <queries>\n${queryTags.join('\n')}\n    </queries>`
  );
  await writeFile(manifestPath, updatedManifest);
}

console.log(`Ensured visibility for ${packageNames.length} supported game packages.`);
