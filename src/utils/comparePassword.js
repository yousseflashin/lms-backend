const bcrypt = require("bcrypt");

const passwordCompare = async (password1, password2) => {
  return password1 === password2;
};

module.exports = passwordCompare;
