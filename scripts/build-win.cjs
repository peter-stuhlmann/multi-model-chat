const { execSync } = require('child_process');
const path = require('path');

// NSIS on some Windows machines cannot write to C:\WINDOWS\TEMP.
// Force TEMP/TMP to the user-level temp directory.
const userTemp = path.join(process.env.LOCALAPPDATA || process.env.USERPROFILE, 'Temp');
process.env.TEMP = userTemp;
process.env.TMP = userTemp;

execSync('electron-builder --win', {
  stdio: 'inherit',
  cwd: path.join(__dirname, '..'),
  env: process.env,
});
