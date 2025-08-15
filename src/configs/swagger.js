const swaggerJsdoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");
const path = require("path");
require("dotenv").config();

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Doraa Elsahel API",
      version: "1.0.0",
      description:
        "API for Doraa Elsahel - A classified advertisements platform. This API provides endpoints for user authentication, advertisement management, category management, and user management.",
    },
    servers: [
      {
       url: 'http://127.0.0.1:' + process.env.SERVER_PORT || 3000,

        description: "Development server",
      },
      {
        url: `${process.env.SWAGGER_BASE_URL + process.env.SERVER_PORT}`,
        description: "Production server",
      },
    ],
  },
  apis: [path.join(__dirname, "../../docs.yml")], // Path to the API docs
};

const specs = swaggerJsdoc(options);

module.exports = { specs, swaggerUi };
