const http = require('k6/http');
const { check } = require('k6');

function login(email, password, baseUrl) {
  const loginUrl = `${baseUrl}/api/users/login`;
  const payload = JSON.stringify({
    email: email,
    password: password,
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const response = http.post(loginUrl, payload, params);

  check(response, {
    'login status is 200': (r) => r.status === 200,
  });

  if (response.status !== 200) {
    throw new Error(`Login failed: ${response.status}`);
  }

  const responseBody = JSON.parse(response.body);
  return responseBody.token;
}

module.exports = { login };