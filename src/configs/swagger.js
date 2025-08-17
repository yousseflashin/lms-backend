const swaggerJsdoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");
const path = require("path");
require("dotenv").config();

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "LMS Chemistry API",
      version: "1.0.0",
      description:
        "API endpoints for LMS Chemistry platform including authentication, course management, chapter management, educational years, lectures, cart management, and payment transactions",
    },
    servers: [
      {
        url: 'http://127.0.0.1:' + (process.env.ADMIN_SERVER_PORT || 3001),
        description: "Development server",
      },
      {
        url: `${process.env.SWAGGER_BASE_URL || 'https://api.lms-chemistry.com'}`,
        description: "Production server",
      },
    ],
  },
  apis: [path.join(__dirname, "../../docs.yml")], // Path to the API docs
};

const specs = swaggerJsdoc(options);

module.exports = { specs, swaggerUi };
