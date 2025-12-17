const products = require('../models/product');

function getProducts() {
  return products;
}

module.exports = { getProducts };