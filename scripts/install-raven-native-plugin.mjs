import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

const root = process.cwd();
const androidRoot = resolve(root, 'android');
const manifestPath = join(androidRoot, 'app/src/main/AndroidManifest.xml');
const appGradlePath = join(androidRoot, 'app/build.gradle');
const capacitorConfig = JSON.parse(await readFile(resolve(root, 'capacitor.config.json'), 'utf8'));
const appId = capacitorConfig.appId;
if (!appId || !/^[A-Za-z_]\w*(\.[A-Za-z_]\w*)+$/.test(appId)) {
  throw new Error('capacitor.config.json must contain a valid dotted appId.');
}

const packagePath = appId.replaceAll('.', '/');
const sourceTemplate = await readFile(resolve(root, 'native/android/RavenNativePlugin.java.template'), 'utf8');
const pluginPath = join(androidRoot, 'app/src/main/java', packagePath, 'RavenNativePlugin.java');
await mkdir(dirname(pluginPath), { recursive: true });
await writeFile(pluginPath, sourceTemplate.replaceAll('{{PACKAGE}}', appId));

const dnsServiceTemplate = await readFile(resolve(root, 'native/android/LocalVpnDnsService.java.template'), 'utf8');
const dnsServicePath = join(androidRoot, 'app/src/main/java', packagePath, 'LocalVpnDnsService.java');
await writeFile(dnsServicePath, dnsServiceTemplate.replaceAll('{{PACKAGE}}', appId));


let manifest = await readFile(manifestPath, 'utf8');
if (!manifest.includes('android.permission.FOREGROUND_SERVICE')) {
  manifest = manifest.replace(/<application\\b/, '    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />\\n\\n    <application');
}
if (!manifest.includes('android:name=".LocalVpnDnsService"')) {
  const service = [
    '        <service',
    '            android:name=".LocalVpnDnsService"',
    '            android:permission="android.permission.BIND_VPN_SERVICE"',
    '            android:exported="false">',
    '            <intent-filter><action android:name="android.net.VpnService" /></intent-filter>',
    '        </service>',
  ].join('\\n');
  if (!manifest.includes('</application>')) throw new Error('Could not locate application closing tag for LocalVpnDnsService.');
  manifest = manifest.replace('</application>', service + '\\n    </application>');
}

if (!manifest.includes('android.permission.QUERY_ALL_PACKAGES')) {
  if (!/<application\b/.test(manifest)) throw new Error('Could not locate application tag in AndroidManifest.xml.');
  manifest = manifest.replace(/<application\b/, '    <uses-permission android:name="android.permission.QUERY_ALL_PACKAGES" />\n\n    <application');
}
await writeFile(manifestPath, manifest);


async function findMainActivities(directory) {
  const matches = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) matches.push(...await findMainActivities(path));
    else if (/^MainActivity\.(java|kt)$/.test(entry.name)) matches.push(path);
  }
  return matches;
}

const javaRoot = join(androidRoot, 'app/src/main/java');
const activities = await findMainActivities(javaRoot);
if (activities.length !== 1) {
  throw new Error('Expected exactly one generated MainActivity.java/kt, found ' + activities.length + '.');
}

const activityPath = activities[0];
let activity = await readFile(activityPath, 'utf8');
if (!activity.includes('registerPlugin(RavenNativePlugin')) {
  const isKotlin = activityPath.endsWith('.kt');
  const importLine = 'import ' + appId + '.RavenNativePlugin' + (isKotlin ? '' : ';');
  if (!activity.includes(importLine)) {
    const packageLine = activity.match(/^package\s+[^\n]+/m);
    if (!packageLine) throw new Error('MainActivity is missing its package declaration.');
    activity = activity.replace(packageLine[0], packageLine[0] + '\n\n' + importLine);
  }

  const superCall = isKotlin
    ? /super\.onCreate\(savedInstanceState\)/
    : /super\.onCreate\(savedInstanceState\);/;
  if (superCall.test(activity)) {
    activity = activity.replace(superCall, (match) => (isKotlin
      ? 'registerPlugin(RavenNativePlugin::class.java)\n        ' + match
      : 'registerPlugin(RavenNativePlugin.class);\n        ' + match));
  } else {
    const classOpen = activity.indexOf('{');
    if (classOpen < 0) throw new Error('Could not locate MainActivity class body.');
    const method = isKotlin
      ? '\n    override fun onCreate(savedInstanceState: android.os.Bundle?) {\n        registerPlugin(RavenNativePlugin::class.java)\n        super.onCreate(savedInstanceState)\n    }\n'
      : '\n    @Override\n    public void onCreate(android.os.Bundle savedInstanceState) {\n        registerPlugin(RavenNativePlugin.class);\n        super.onCreate(savedInstanceState);\n    }\n';
    activity = activity.slice(0, classOpen + 1) + method + activity.slice(classOpen + 1);
  }
  await writeFile(activityPath, activity);
}

console.log('Installed RavenNative into generated Android project for ' + appId + '.');
