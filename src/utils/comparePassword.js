const bcrypt = require("bcrypt");

const passwordCompare = async (plainPassword, hashedPassword) => {
  return await bcrypt.compare(plainPassword, hashedPassword);
};

module.exports = passwordCompare;
