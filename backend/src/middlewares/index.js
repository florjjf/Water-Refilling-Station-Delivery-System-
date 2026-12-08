const { errorHandler } = require('./errorHandler.middleware');
const { notFoundHandler } = require('./notFound.middleware');

module.exports = {
  errorHandler,
  notFoundHandler,
};
