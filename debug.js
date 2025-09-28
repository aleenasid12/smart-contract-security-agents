console.log("Debug: Starting...");

try {
  console.log("Debug: Importing config...");
  import('dotenv').then(({ config }) => {
    console.log("Debug: Dotenv imported, calling config...");
    config();
    console.log("Debug: Config loaded successfully");

    console.log("Debug: Importing logger...");
    return import('./src/utils/logger.js');
  }).then(({ logger }) => {
    console.log("Debug: Logger imported successfully");
    logger.info('System', 'Logger is working!');

    console.log("Debug: Importing A2A...");
    return import('./src/utils/a2a.js');
  }).then(({ A2A }) => {
    console.log("Debug: A2A imported successfully");

    console.log("Debug: Testing basic functionality...");
    const bus = new A2A();
    console.log("Debug: A2A bus created successfully");

    console.log("Debug: All basic components working!");
  }).catch(error => {
    console.error("Debug: Error occurred:", error);
    console.error("Debug: Error stack:", error.stack);
  });
} catch (error) {
  console.error("Debug: Sync error:", error);
}