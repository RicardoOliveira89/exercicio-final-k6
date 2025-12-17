# API Checkout Rest
API para registro, login, listagem de usuários e produtos, e checkout com boleto ou cartão.

## Instalação

```bash
npm install express jsonwebtoken swagger-ui-express
```

## Exemplos de chamadas

### Registro de usuário
```bash
curl -X POST http://localhost:3000/api/users/register \
	-H "Content-Type: application/json" \
	-d '{"name":"Novo Usuário","email":"novo@email.com","password":"senha123"}'
```

### Login
```bash
curl -X POST http://localhost:3000/api/users/login \
	-H "Content-Type: application/json" \
	-d '{"email":"novo@email.com","password":"senha123"}'
```

### Listar usuários
```bash
curl -X GET http://localhost:3000/api/users \
	-H "Content-Type: application/json"
```

### Listar produtos
```bash
curl -X GET http://localhost:3000/api/products \
	-H "Content-Type: application/json"
```

### Checkout (boleto)
```bash
curl -X POST http://localhost:3000/api/checkout \
	-H "Content-Type: application/json" \
	-H "Authorization: Bearer <TOKEN_JWT>" \
	-d '{
		"items": [{"productId":1,"quantity":2}],
		"freight": 20,
		"paymentMethod": "boleto"
	}'
```

### Checkout (cartão de crédito)
```bash
curl -X POST http://localhost:3000/api/checkout \
	-H "Content-Type: application/json" \
	-H "Authorization: Bearer <TOKEN_JWT>" \
	-d '{
		"items": [{"productId":2,"quantity":1}],
		"freight": 15,
		"paymentMethod": "credit_card",
		"cardData": {
			"number": "4111111111111111",
			"name": "Nome do Titular",
			"expiry": "12/30",
			"cvv": "123"
		}
	}'
```

## Como rodar

```bash
node rest/server.js
```
Acesse a documentação Swagger em [http://localhost:3000/api-docs](http://localhost:3000/api-docs)

## Endpoints
- POST `/api/users/register` — Registro de usuário
- POST `/api/users/login` — Login (retorna token JWT)
- GET `/api/users` — Listar usuários cadastrados
- GET `/api/products` — Listar produtos cadastrados
- POST `/api/checkout` — Checkout (requer token JWT)

## Regras de Checkout
- Só pode fazer checkout com token JWT válido
- Informe lista de produtos, quantidades, valor do frete, método de pagamento e dados do cartão se necessário
- 5% de desconto no valor total se pagar com cartão
- Resposta do checkout contém valor final

## Banco de dados
- Usuários e produtos em memória (veja arquivos em `src/models`)

## Documentação
- Swagger disponível em `/api-docs`

## Explanação dos Testes e requisitos do exercício

- Para rodar os testes localmente utilizar o prompt: 
	`$ BASE_URL="http://localhost:3000" k6 run test/k6/******.js`
- Para rodar os testes com emissão de novo relatório utilizar o prompt: 
	`$ K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=html-report.html K6_WEB_DASHBOARD_PERIOD=1s BASE_URL="http://localhost:3000" k6 run test/k6/*******.js`

### THRESHOULDS
- O código abaixo está armazenado no arquivo `test/k6/checkout.test.js` e demontra o uso do conceito de Threshoulds, onde 95% das requisições devem responder em menos de 2000ms
```
	thresholds: {
        http_req_duration: ['p(95)<2000'],
    }
``` 
### CHECKS
- É uma verificação automática que valida se a resposta esperada ocorreu no retorno de uma requisição. O Check foi implementado no `Register User` no arquivo `test/k6/checkout.test.js` conforme trecho de código abaixo:
```
	const response = http.post(registerUrl, payload, params);
    check(response, {
        'register status is 201': (r) => r.status === 201,
    });
```
- E também no `checkout`, no mesmo arquivo, no trecho de código seguinte:
```
	const response = http.post(checkoutUrl, payload, params);
    check(response, {
        'checkout status is 200': (r) => r.status === 200,
    });
```
- Houve utilização do check também no arquivo `login.test.js`:
```
	check(response, {
        'login status is 200': (r) => r.status === 200,
    });
```

### TRENDS
- Trata-se de um tipo de métrica usado para medir e analisar a distribuição de valores ao longo do tempo. No contexto da aplicação o Trend foi utilizado para avaliar o tempo de resposta do `checkout`, como pode-se observar através do trecho de código abaixo onde foi empregado na aplicação:
```
	import { Trend } from 'k6/metrics';
	const checkoutTrend = new Trend('checkout_duration');
	checkoutTrend.add(response.timings.duration);

```

### FAKER
- A faker trata-se de uma biblioteca usada para gerar dados aleatórios. No contexto da aplicação ela foi utlizada para gerar nomes e emails aleatórios dentro do arquivo `test/k6/checkout.test.js`.
```
	import faker from "k6/x/faker";
 	const name = faker.person.firstName();
    const email =`${name}${faker.person.email()}`;
```

### VARIÁVEL DE AMBIENTE
- A variável de ambiente é um valor externo ao script usado para configurar o teste sem alterar o código. No contexto da implementação, ela está definindo a URL. Foi implementada através do arquivo `baseUrlHelper.js` e importada no arquivo `test/k6/checkout.test.js`.
- Código do arquivo `baseUrlHelper.js`
```
	function getBaseUrl() {
  		const baseUrl = __ENV.BASE_URL;
  		if (!baseUrl) {
    		throw new Error('BASE_URL environment variable is required');
  		}
  		return baseUrl;
	}

	module.exports = { getBaseUrl };
```
- Trecho da importação no arquivo `test/k6/checkout.test.js`
```
	import { getBaseUrl } from './helpers/baseUrlHelper.js';
  	const baseUrl = getBaseUrl();
```
- Para rodar o teste localmente deve-se utilizar o seguinte prompt no terminal: `$ BASE_URL="http://localhost:3000" k6 run test/k6/checkout.test.js`

### STAGES
- O código abaixo está armazenado no arquivo `test/k6/checkout.test.js` e demontra o uso do conceito de Stages, onde nos primeiros 2s sobe para 5 VUs, nos próximos 5s sobe para 10 VUs, mantendo o mesmo número durante os 5s subsequentes, e finalizando nos últimos 3s o total de VUs.
```
	stages: [
        {duration: '2s', target: 5},
        {duration: '5s', target: 10},
        {duration: '5s', target: 10},
        {duration: '3s', target: 0},
    ],
``` 

### USO DE TOKEN DE AUTENTICAÇÃO E REAPROVEITAMENTO DE RESPOSTA
- O token de autenticação foi obtido na resposta do login, e este token que foi obtido está sendo reaproveitado no cabeçalho `Authorization` da requisição POST para `/api/checkout` 
- Trecho de código onde retorna o token na requisição do login:
```
	let token;
	group('Login User', function () {
    	token = login(email, password, baseUrl);
	});
```
- Trecho de código onde o token obtido no login é reaproveitado no cabeçalho `Authorization` da requisição POST para `/api/checkout`:
```
	const params = {
    	headers: {
        	'Content-Type': 'application/json',
        	'Authorization': `Bearer ${token}`,
    	},
	};
```

### DATA-DRIVING TESTING
- O Data-Driving Testing foi implementado no arquivo `login.test.js` usando o `SharedArray` para carregar dados de usuários de um arquivo JSON (`login.test.data.json`) criado numa pasta `data`.
Trecho de código onde são carregados os dados externos:
```
import { SharedArray } from 'k6/data';

const users = new SharedArray('users', function() {
    return JSON.parse(open('./data/login.test.data.json'));  
});
```
- Trecho de código onde os dados obtidos são utilizados no teste:
```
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
    ...
};  
```

### GROUPS E HELPERS
- O código abaixo está armazenado no arquivo `test/k6/checkout.test.js` e demontra o uso do conceito de Groups e dentro dele faço uso de um Helper, uma função de login, que foi importada de um outro script javascript.
```
 	group('Login User', function () {
        token = login(email, password, baseUrl);
    });
```

### RELATÓRIO HTML
- O último relatório emitido pode ser visualizado através do arquivo `html-report.html`
- Para emitir um novo relatório deve-se executar o seguinte prompt no terminal: 
	`$ K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=html-report.html K6_WEB_DASHBOARD_PERIOD=1s BASE_URL="http://localhost:3000" k6 run test/k6/******.js`