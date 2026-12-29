export const EXAMPLE_A = `import { formatPrice } from './format';
import { getCart } from './cart';

const TAX_RATE = 0.21;
const FREE_SHIPPING_FROM = 50;

// Returns the total the customer pays
export function getTotal(items) {
  let subtotal = 0;
  for (const item of items) {
    subtotal += item.price;
  }
  const shipping = subtotal > FREE_SHIPPING_FROM ? 0 : 4.99;
  return subtotal * (1 + TAX_RATE) + shipping;
}

export function showTotal() {
  const total = getTotal(getCart());
  console.log(total);
  return formatPrice(total);
}
`;

export const EXAMPLE_B = `import { getCart } from './cart';
import { formatPrice } from './format';

const TAX_RATE = 0.21;
const FREE_SHIPPING_FROM = 60;

// Returns the total the customer pays, tax included
export function getTotal(items) {
  let subtotal = 0;
  for (const item of items) {
    subtotal += item.price * item.quantity;
  }
  const shipping = subtotal >= FREE_SHIPPING_FROM ? 0 : 4.99;
  return subtotal * (1 + TAX_RATE) + shipping;
}

export function showTotal() {
  const total = getTotal(getCart());
  return formatPrice(total);
}

export const isEmpty = () => getCart().length === 0;
`;
