function getAuthPayload(user) {
  return {
    id: user.id,
    phone: user.phone,
    role: user.role,
  };
}

module.exports = getAuthPayload;
