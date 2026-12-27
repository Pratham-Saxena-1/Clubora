const Recruitment = require('../models/Recruitment');

function isOpen(role, now = new Date()) {
  return role?.status === 'Open' && (!role.deadline || role.deadline > now);
}

async function requireOpenRole(id) {
  const role = await Recruitment.findById(id);
  if (!isOpen(role)) {
    throw Object.assign(new Error(role ? 'Applications for this vacancy have closed.' : 'Vacancy not found.'), {
      statusCode: role ? 409 : 404, code: role ? 'VACANCY_CLOSED' : 'NOT_FOUND'
    });
  }
  return role;
}

module.exports = { isOpen, requireOpenRole };
