module.exports = {
  apps: [
    {
      name: 'adesh-backend',
      cwd: './backend',
      script: './src/server.js',
      windowsHide: true,
      autorestart: true
    },
    {
      name: 'adesh-frontend',
      cwd: './frontend',
      script: './node_modules/vite/bin/vite.js',
      args: '--port 5173',
      windowsHide: true,
      autorestart: true
    }
  ]
};