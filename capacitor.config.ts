const config = {
  appId: 'com.chaoscards.game',
  appName: 'Chaos Cards',
  webDir: 'dist',
  bundledWebRuntime: false,
  backgroundColor: '#100D1C',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
