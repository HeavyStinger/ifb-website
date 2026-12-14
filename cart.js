// The cart lives in this browser only. The Checkout button is not connected to anything yet.
const storageKey = 'ifb-cart';
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function loadCart() {
	try {
		return JSON.parse(localStorage.getItem(storageKey)) || [];
	} catch {
		return [];
	}
}

let cart = loadCart();

const drawer = document.createElement('dialog');
drawer.className = 'cart-drawer';
drawer.setAttribute('aria-labelledby', 'cart-title');
drawer.innerHTML = `
	<div class="cart-drawer__inner">
		<div class="cart-drawer__head">
			<h2 class="cart-drawer__title" id="cart-title">Your cart</h2>
			<button class="cart-drawer__close" type="button" aria-label="Close cart">
				<i class="bi bi-x-lg" aria-hidden="true"></i>
			</button>
		</div>
		<div class="cart-drawer__empty">
			<p>Your cart is empty.</p>
			<a class="text-link" href="shop.html">Shop jewelry</a>
		</div>
		<ul class="cart-drawer__list"></ul>
		<div class="cart-drawer__foot">
			<p class="cart-drawer__total"><span>Subtotal</span> <span data-subtotal></span></p>
			<button class="btn btn--dark cart-drawer__checkout" type="button">Checkout</button>
		</div>
	</div>
`;
document.body.append(drawer);

const toast = document.createElement('p');
toast.className = 'toast';
toast.setAttribute('role', 'status');
document.body.append(toast);
let toastTimer;

function showToast(text) {
	clearTimeout(toastTimer);
	toast.textContent = text;
	toast.classList.add('is-visible');
	toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3000);
}

const cartList = drawer.querySelector('.cart-drawer__list');
const cartButton = document.querySelector('.cart');
const badge = cartButton.querySelector('.cart__count');

const itemCount = () => cart.reduce((total, item) => total + item.quantity, 0);
const subtotal = () => cart.reduce((total, item) => total + item.price * item.quantity, 0);

function cartRow(item) {
	const row = document.createElement('li');
	row.className = 'cart-item';
	row.dataset.name = item.name;
	row.innerHTML = `
		<img class="cart-item__image" alt="" width="80" height="80">
		<div class="cart-item__details">
			<p class="cart-item__name"></p>
			<p class="cart-item__price"></p>
			<div class="cart-item__quantity">
				<button type="button" data-change="-1">&minus;</button>
				<span></span>
				<button type="button" data-change="1">+</button>
			</div>
		</div>
		<button class="cart-item__remove" type="button">Remove</button>
	`;
	row.querySelector('img').src = item.image;
	row.querySelector('.cart-item__name').textContent = item.name;
	row.querySelector('.cart-item__price').textContent = money.format(item.price);
	row.querySelector('.cart-item__quantity span').textContent = item.quantity;
	row.querySelector('[data-change="-1"]').setAttribute('aria-label', `One fewer ${item.name}`);
	row.querySelector('[data-change="1"]').setAttribute('aria-label', `One more ${item.name}`);
	row.querySelector('.cart-item__remove').setAttribute('aria-label', `Remove ${item.name}`);
	return row;
}

function render() {
	const count = itemCount();
	badge.textContent = count;
	badge.hidden = count === 0;
	cartButton.setAttribute('aria-label', count === 1 ? 'Cart, 1 item' : `Cart, ${count} items`);

	cartList.replaceChildren(...cart.map(cartRow));
	drawer.querySelector('[data-subtotal]').textContent = money.format(subtotal());
	drawer.querySelector('.cart-drawer__empty').hidden = count > 0;
	drawer.querySelector('.cart-drawer__foot').hidden = count === 0;

	// A product already in the cart has its button switched off; aria-disabled keeps keyboard focus on it
	const added = new Set(cart.map((item) => item.name));
	document.querySelectorAll('.product').forEach((product) => {
		const button = product.querySelector('.product__add');
		const inCart = added.has(product.querySelector('.product__name').textContent);
		button.setAttribute('aria-disabled', inCart);
		button.textContent = inCart ? 'Added' : 'Add to cart';
	});
}

function save() {
	try {
		localStorage.setItem(storageKey, JSON.stringify(cart));
	} catch {
		// Storage can be blocked; the cart then lasts until the page is left
	}
	render();
}

function changeQuantity(name, change) {
	const item = cart.find((entry) => entry.name === name);
	item.quantity += change;
	cart = cart.filter((entry) => entry.quantity > 0);
	save();
}

function addToCart(product) {
	const name = product.querySelector('.product__name').textContent;
	if (cart.some((item) => item.name === name)) return;
	cart.push({
		name,
		price: Number(product.querySelector('.product__price').textContent.replace(/[^\d.]/g, '')),
		image: product.querySelector('.product__image').getAttribute('src'),
		quantity: 1,
	});
	save();
	showToast('Item added to cart');
}

// The drawer slides out before the dialog is closed. With reduced motion there is no animation to wait for.
function closeDrawer() {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
		drawer.close();
		return;
	}
	drawer.classList.add('is-closing');
	drawer.addEventListener('animationend', () => drawer.close(), { once: true });
}

// Escape would otherwise close the dialog at once
drawer.addEventListener('cancel', (event) => {
	event.preventDefault();
	closeDrawer();
});
drawer.addEventListener('close', () => drawer.classList.remove('is-closing'));

document.addEventListener('click', (event) => {
	const addButton = event.target.closest('.product__add');
	if (addButton) addToCart(addButton.closest('.product'));
});

cartButton.addEventListener('click', () => drawer.showModal());

drawer.addEventListener('click', (event) => {
	// A click on the dialog element itself is a click on the backdrop
	if (event.target === drawer || event.target.closest('.cart-drawer__close')) {
		closeDrawer();
		return;
	}

	const row = event.target.closest('.cart-item');
	if (!row) return;
	const { name } = row.dataset;
	const stepper = event.target.closest('[data-change]');

	if (event.target.closest('.cart-item__remove')) {
		changeQuantity(name, -Infinity);
	} else if (stepper) {
		const { change } = stepper.dataset;
		changeQuantity(name, Number(change));
		// The row was rebuilt, so put keyboard focus back on the same button
		const rebuilt = [...cartList.children].find((item) => item.dataset.name === name);
		rebuilt?.querySelector(`[data-change="${change}"]`).focus();
	}
});

// Keep other open tabs in step
addEventListener('storage', (event) => {
	if (event.key !== storageKey) return;
	cart = loadCart();
	render();
});

render();
