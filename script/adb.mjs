import isWindows from 'licia/isWindows.js'
import isMac from 'licia/isMac.js'
import normalizePath from 'licia/normalizePath.js'
import path from 'path'

const adbDir = resolve(__dirname, '../resources/adb')

await fs.ensureDir(adbDir)

const platformToolsPath = resolve(
  adbDir,
  `platform-tools-latest-${isWindows ? 'windows' : isMac ? 'darwin' : 'linux'}.zip`
)
const platformToolsDir = resolve(adbDir, 'platform-tools')
const downloadUrl = `https://dl.google.com/android/repository/platform-tools-latest-${
  isWindows ? 'windows' : isMac ? 'darwin' : 'linux'
}.zip`
await $`curl -Lk ${downloadUrl} > ${platformToolsPath}`
// Windows Git Bash 未预装 unzip 且 GNU tar 会把盘符 D: 解析为远程主机，改用 PowerShell Expand-Archive 解压
if (isWindows) {
  const psCommand = `Expand-Archive -LiteralPath '${platformToolsPath}' -DestinationPath '${adbDir}' -Force`
  await $`powershell -NoProfile -NonInteractive -Command ${psCommand}`
} else {
  await $`unzip -o ${platformToolsPath} -d ${adbDir}`
}
await fs.remove(platformToolsPath)

let files = ['adb']
if (isWindows) {
  files = ['adb.exe', 'AdbWinApi.dll', 'AdbWinUsbApi.dll']
}
for (let i = 0, len = files.length; i < len; i++) {
  const file = files[i]
  await fs.copy(resolve(platformToolsDir, file), resolve(adbDir, file))
}

await fs.remove(platformToolsDir)

function resolve(...args) {
  return normalizePath(path.resolve(...args))
}
