import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const appGradlePath = resolve('android/app/build.gradle');
let appGradle = await readFile(appGradlePath, 'utf8');
const runNumber = process.env.GITHUB_RUN_NUMBER || '1';
if (!/^\d+$/.test(runNumber) || Number(runNumber) < 1) {
  throw new Error('GITHUB_RUN_NUMBER must be a positive integer.');
}

if (!/applicationId\s+["'][^"']+["']/.test(appGradle)) {
  throw new Error('Could not locate applicationId in the generated Android app Gradle file.');
}
appGradle = appGradle.replace(
  /applicationId\s+["'][^"']+["']/,
  'applicationId "com.ravenxd.optimizer"'
);

if (!/versionCode\s+\d+/.test(appGradle)) {
  throw new Error('Could not locate versionCode in the generated Android app Gradle file.');
}
appGradle = appGradle.replace(/versionCode\s+\d+/, `versionCode ${runNumber}`);

if (!appGradle.includes('signingConfigs {')) {
  appGradle = appGradle.replace(
    /android\s*\{/,
    `android {
    signingConfigs {
        release {
            def keystorePath = System.getenv("ANDROID_KEYSTORE_PATH")
            storeFile(keystorePath ? file(keystorePath) : null)
            storePassword(System.getenv("ANDROID_KEYSTORE_PASSWORD"))
            keyAlias(System.getenv("ANDROID_KEYSTORE_ALIAS"))
            keyPassword(System.getenv("ANDROID_KEYSTORE_PASSWORD"))
        }
    }`
  );
}

const releaseBuildType = /release\s*\{/;
const buildTypesStart = appGradle.indexOf('buildTypes {');
if (buildTypesStart < 0) {
  throw new Error('Could not locate buildTypes in the generated Android app Gradle file.');
}
const releaseIndex = appGradle.indexOf('release {', buildTypesStart);
if (releaseIndex < 0 || !releaseBuildType.test(appGradle.slice(releaseIndex))) {
  throw new Error('Could not locate the release build type in the generated Android app Gradle file.');
}
const releaseBodyStart = releaseIndex + 'release {'.length;
const releaseBodyEnd = appGradle.indexOf('}', releaseBodyStart);
if (releaseBodyEnd < 0) {
  throw new Error('Could not locate the end of the release build type in the generated Android app Gradle file.');
}
const releaseBody = appGradle.slice(releaseBodyStart, releaseBodyEnd);
if (!/signingConfig\s+signingConfigs\.release/.test(releaseBody)) {
  appGradle = `${appGradle.slice(0, releaseBodyStart)}\n            signingConfig signingConfigs.release${appGradle.slice(releaseBodyStart)}`;
}

const signingConfigsStart = appGradle.indexOf('signingConfigs {');
const correctedBuildTypesStart = appGradle.indexOf('buildTypes {');
if (signingConfigsStart >= 0 && signingConfigsStart < correctedBuildTypesStart) {
  const beforeBuildTypes = appGradle.slice(0, correctedBuildTypesStart)
    .replace(/^\s*signingConfig signingConfigs\.release\s*$/m, '');
  appGradle = beforeBuildTypes + appGradle.slice(correctedBuildTypesStart);
}

await writeFile(appGradlePath, appGradle);
console.log(`Configured signed release APKs for com.ravenxd.optimizer (versionCode ${runNumber}).`);
