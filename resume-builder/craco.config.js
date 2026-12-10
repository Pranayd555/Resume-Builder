const { marketingPagesMiddleware } = require('./marketing/dev-server');

module.exports = {
  // `npm start`: serve the static marketing pages before the React app's
  // history fallback, as Cloudflare Pages does in production.
  devServer: (devServerConfig) => {
    const setupMiddlewares = devServerConfig.setupMiddlewares;
    devServerConfig.setupMiddlewares = (middlewares, devServer) => {
      const result = setupMiddlewares ? setupMiddlewares(middlewares, devServer) : middlewares;
      result.unshift({ name: 'marketing-pages', middleware: marketingPagesMiddleware });
      return result;
    };
    return devServerConfig;
  },
  webpack: {
    configure: (webpackConfig, { env }) => {
      // Disable source maps in production to prevent code exposure
      if (env === 'production') {
        webpackConfig.devtool = false;
      }

      // Ignore source map warnings from CKEditor
      webpackConfig.ignoreWarnings = [
        {
          module: /node_modules\/@ckeditor/,
          message: /Failed to parse source map/,
        },
        {
          message: /Failed to parse source map from 'ckeditor\.js\.map'/,
        }
      ];

      return webpackConfig;
    },
  },
};
