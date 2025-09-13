const Joi = require("joi");

const phoneSchema = Joi.object({
  studentPhone: Joi.string()
    .pattern(/^0(10|11|12|15)\d{8}$/) // must start with 010/011/012/015 + 8 digits
    .required()
}).unknown(true); // ✅ allow other fields

module.exports = phoneSchema;