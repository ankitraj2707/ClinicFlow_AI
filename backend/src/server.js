const app = require("./app");
const config = require("./config/env");

app.listen(config.port, () => {
  console.log(
    `[ClinicFlow AI] Server running in ${config.nodeEnv} mode on http://localhost:${config.port}`,
  );
});
