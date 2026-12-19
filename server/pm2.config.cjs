module.exports = {
  apps: [
    {
      name: "buddy-server",
      script: "npm run start",
      //      instances: "max",
      autorestart: true,
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
