import http from 'k6/http';
import { check, sleep } from 'k6';
import { getBaseUrl } from './helpers/baseUrlHelper.js';
import { SharedArray } from 'k6/data';

const users = new SharedArray('users', function() {
    return JSON.parse(open('./data/login.test.data.json'));  
})

export const options = {
    VUS: 10,
    duration: '10s',
    thresholds: {
        http_req_duration: ['p(95)<2000'],
    }
};

export default function(){
    const user = users[(__VU - 1) % users.length];

    const email = user.email;
    const password = user.password;
    
    const response = http.post(
        `${getBaseUrl()}/api/users/login`, 
        JSON.stringify({
            email: email,
            password: password,
        }), 
        {headers: {
          'Content-Type': 'application/json'
        }}
    );
    check(response, {
        'login status is 200': (r) => r.status === 200,
    });
    
    if (response.status !== 200) {
        throw new Error(`Login failed: ${response.status}`);
    }

    sleep(1);
};