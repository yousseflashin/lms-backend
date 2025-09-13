function getAuthPayload(user) {
  return {
    id: user.user_id,
    phone: user.phone,
    role: user.role,
  };
}

module.exports = getAuthPayload;
