const filters = document.querySelectorAll('input[name="category"]');
const heading = document.querySelector('.shop h1');

// The filter itself is CSS only. This script opens the page on the category in
// the link (shop.html?category=rings) and keeps the heading, tab title and address in step.
function showCategory(radio) {
	const label = radio.labels[0].querySelector('.browse__label').textContent;
	heading.textContent = label;
	document.title = `${label} | IFB`;
}

const requested = new URLSearchParams(location.search).get('category');
const initial = [...filters].find((radio) => radio.value === requested);
if (initial) {
	initial.checked = true;
	showCategory(initial);
}

filters.forEach((radio) => {
	radio.addEventListener('change', () => {
		showCategory(radio);
		const url = radio.value === 'all' ? location.pathname : `?category=${radio.value}`;
		history.replaceState(null, '', url);
	});
});

const list = document.querySelector('.shop__list');
const featuredOrder = [...list.children];
const sortSelect = document.querySelector('#sort');
const filterMenu = document.querySelector('.filter');
const priceBoxes = [...document.querySelectorAll('input[name="price"]')];
const selectedCount = document.querySelector('.filter__selected');
const productCount = document.querySelector('.shop__count');
const emptyMessage = document.querySelector('.shop__empty');

const priceOf = (product) => Number(product.querySelector('.product__price').textContent.replace(/[^\d.]/g, ''));
const nameOf = (product) => product.querySelector('.product__name').textContent;

const comparisons = {
	'price-low': (a, b) => priceOf(a) - priceOf(b),
	'price-high': (a, b) => priceOf(b) - priceOf(a),
	name: (a, b) => nameOf(a).localeCompare(nameOf(b)),
};

function sortProducts() {
	const compare = comparisons[sortSelect.value];
	sortSelect.closest('.sort').classList.toggle('is-active', Boolean(compare));
	list.append(...(compare ? [...featuredOrder].sort(compare) : featuredOrder));
}

// The category is hidden by CSS; price is handled here. The count has to consider both.
function filterProducts() {
	const category = [...filters].find((radio) => radio.checked).value;
	const ranges = priceBoxes.filter((box) => box.checked);
	let shown = 0;

	featuredOrder.forEach((product) => {
		const price = priceOf(product);
		const inPrice = ranges.length === 0
			|| ranges.some((box) => price >= Number(box.dataset.min) && price < Number(box.dataset.max));
		product.hidden = !inPrice;
		if (inPrice && (category === 'all' || product.dataset.category === category)) shown += 1;
	});

	productCount.textContent = `${shown} ${shown === 1 ? 'product' : 'products'}`;
	emptyMessage.hidden = shown > 0;
	selectedCount.textContent = ranges.length ? ` (${ranges.length})` : '';
}

sortSelect.addEventListener('change', sortProducts);
priceBoxes.forEach((box) => box.addEventListener('change', filterProducts));
filters.forEach((radio) => radio.addEventListener('change', filterProducts));

document.querySelector('.filter__clear').addEventListener('click', () => {
	priceBoxes.forEach((box) => {
		box.checked = false;
	});
	filterProducts();
});

// The filter panel closes on a click outside it or on Escape
document.addEventListener('click', (event) => {
	if (!filterMenu.contains(event.target)) filterMenu.open = false;
});
filterMenu.addEventListener('keydown', (event) => {
	if (event.key !== 'Escape') return;
	filterMenu.open = false;
	filterMenu.querySelector('summary').focus();
});

// The browser may restore the form after going back, so apply whatever is selected
sortProducts();
filterProducts();
