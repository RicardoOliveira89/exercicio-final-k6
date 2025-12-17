import http from 'k6/http';
import { check, group } from 'k6';
import { Trend } from 'k6/metrics';
import { getBaseUrl } from './helpers/baseUrlHelper.js';
import { login } from './helpers/loginHelper.js';
import faker from "k6/x/faker";

const checkoutTrend = new Trend('checkout_duration');

export const options = {
    stages: [
        {duration: '2s', target: 5},
        {duration: '5s', target: 10},
        {duration: '5s', target: 10},
        {duration: '3s', target: 0},
    ],
    thresholds: {
        http_req_duration: ['p(95)<2000'],
    }
};

export default function () {
    const baseUrl = getBaseUrl();
    const name = faker.person.firstName();
    const email =`${name}${faker.person.email()}`;
    const password = 'password123';

    group('Register User', function () {
        const registerUrl = `${baseUrl}/api/users/register`;
        const payload = JSON.stringify({
            name: name,
            email: email,
            password: password,
        });

        const params = {
            headers: {
                'Content-Type': 'application/json',
            },
        };

        const response = http.post(registerUrl, payload, params);

        check(response, {
            'register status is 201': (r) => r.status === 201,
        });
    });

    let token;
    group('Login User', function () {
        token = login(email, password, baseUrl);
    });

    group('Checkout', function () {
        const checkoutUrl = `${baseUrl}/api/checkout`;
        const payload = JSON.stringify({
            items: [{ productId: 1, quantity: 2 }],
            freight: 20,
            paymentMethod: 'boleto',
        });

        const params = {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
        };

        const response = http.post(checkoutUrl, payload, params);

        check(response, {
            'checkout status is 200': (r) => r.status === 200,
        });

        checkoutTrend.add(response.timings.duration);
    });
}