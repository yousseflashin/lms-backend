const bcrypt = require("bcrypt");

const passwordCompare = async (password1, password2) => {
  return await bcrypt.compare(password1, password2);
};

module.exports = passwordCompare;
