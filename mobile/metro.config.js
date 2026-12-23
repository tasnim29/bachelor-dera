// Lets the app use plain TypeScript from the website's src/ folder, such as the Bangla texts.
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);
const shared = path.resolve(__dirname, "../src");
config.watchFolders = [...(config.watchFolders ?? []), shared];

// Packages used by shared files, such as React, come from the app's own node_modules, never the website's.
const resolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const fromShared = path.resolve(context.originModulePath).startsWith(shared);
  const isPackage = !moduleName.startsWith(".") && !moduleName.startsWith("@/") && !path.isAbsolute(moduleName);
  const next = fromShared && isPackage ? { ...context, originModulePath: path.join(__dirname, "package.json") } : context;
  return (resolve ?? context.resolveRequest)(next, moduleName, platform);
};

module.exports = config;
