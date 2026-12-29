/* Карточка шины: поведение блоков страницы. Общее поведение — в ../shared/js/.
   Обработчики — делегированием на document, чтобы работали и на добавленных позже элементах. */
(function () {
	'use strict';

	var START = 1;       // сколько отзывов видно сразу; следующий виден началом
	var PAGE = 10;       // сколько добавляет «Показать ещё»
	var MAX_PHOTOS = 5;  // сколько фото можно приложить к отзыву

	var $ = function (sel, root) { return (root || document).querySelector(sel); };
	var $$ = function (sel, root) { return Array.from((root || document).querySelectorAll(sel)); };
	var press = function (el, on) { el.setAttribute('aria-pressed', String(on)); };
	var plural = function (n, one, few, many) {
		var d = n % 10, h = n % 100;
		return d === 1 && h !== 11 ? one : d > 1 && d < 5 && (h < 12 || h > 14) ? few : many;
	};
	var calm = matchMedia('(prefers-reduced-motion: reduce)');
	var scrollMode = function () { return calm.matches ? 'auto' : 'smooth'; };

	/* ---------- отзывы: фильтры, порядок, «Показать ещё» ---------- */

	var list = $('[data-prd-list]');
	var filter = { rating: '', size: '', photo: false, sort: 'likes', limit: START };

	var ORDER = {
		likes: function (a, b) { return b.dataset.likes - a.dataset.likes; },
		date: function (a, b) { return b.dataset.date.localeCompare(a.dataset.date); },
		high: function (a, b) { return b.dataset.rating - a.dataset.rating; },
		low: function (a, b) { return a.dataset.rating - b.dataset.rating; }
	};

	function render() {
		var active = Boolean(filter.rating || filter.size || filter.photo);
		var all = $$('[data-prd-review]', list).sort(ORDER[filter.sort]);
		var fit = all.filter(function (el) {
			return (!filter.rating || el.dataset.rating === filter.rating) &&
				(!filter.size || el.dataset.size === filter.size) &&
				(!filter.photo || 'photo' in el.dataset);
		});
		all.forEach(function (el) {
			var i = fit.indexOf(el);
			var peek = i === filter.limit;
			el.hidden = i < 0 || i > filter.limit;
			el.classList.toggle('is-peek', peek);
			el.inert = peek;
			list.append(el);
		});

		$$('[data-prd-rating]').forEach(function (b) { press(b, b.dataset.prdRating === filter.rating); });
		$$('[data-prd-size]').forEach(function (b) { press(b, b.dataset.prdSize === filter.size); });
		press($('[data-prd-withphoto]'), filter.photo);

		var found = $('[data-prd-found]');
		found.hidden = !active;
		$('span', found).textContent = !active ? '' : fit.length
			? plural(fit.length, 'Найден ', 'Найдено ', 'Найдено ') + fit.length + '\u00a0' + plural(fit.length, 'отзыв', 'отзыва', 'отзывов')
			: 'Таких отзывов пока нет';

		var shown = Math.min(filter.limit, fit.length);
		$('[data-prd-showmore]').hidden = shown >= fit.length;
		$('[data-prd-shown]').textContent = active ? '' : 'Показано ' + shown + ' из\u00a0' + all.length;
		var open = filter.limit > START && fit.length > START;
		$('[data-prd-collapse]').hidden = !open;
		$('[data-prd-morewrap]').hidden = active && shown >= fit.length && !open;
		clamp();
	}

	function setFilter(changes) {
		// список уже раскрывали — после фильтра не сворачиваем его до одного отзыва
		Object.assign(filter, { limit: filter.limit > START ? START + PAGE : START }, changes);
		render();
	}

	function showMore(byKeyboard) {
		var old = filter.limit;
		filter.limit += PAGE;
		render();
		var fresh = $$('[data-prd-review]:not([hidden]):not(.is-peek)', list).slice(old);
		fresh.forEach(function (el, i) {
			// первый из новых уже был виден началом: он только проявляется, остальные чуть всплывают
			var from = { opacity: i ? 0 : 0.4 };
			if (i && !calm.matches) from.transform = 'translateY(12px)';
			el.animate([from, { opacity: 1, transform: 'none' }], { duration: 300, delay: Math.min(i, 5) * 50, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' });
		});
		if (byKeyboard && fresh[0]) {
			fresh[0].tabIndex = -1;
			fresh[0].focus({ preventScroll: true });
		}
	}

	/* список и раскрытые тексты — в первоначальный вид, фильтры остаются; возвращаем к началу отзывов */
	function collapse() {
		filter.limit = START;
		$$('[data-prd-clamp]', list).forEach(function (el) { delete el.dataset.open; });
		render();
		var tools = $('[data-prd-tools]');
		var oneColumn = $('.prd-summary').getBoundingClientRect().bottom <= tools.getBoundingClientRect().top;
		(oneColumn ? tools : $('#reviews')).scrollIntoView({ behavior: 'instant' });
		list.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
		var more = $('[data-prd-showmore]');
		if (!more.hidden) more.focus({ preventScroll: true });
	}

	/* длинный текст сворачивается, кнопка видна только там, где он не поместился */
	function clamp() {
		$$('[data-prd-clamp]', list).forEach(function (text) {
			if (text.dataset.open || !text.offsetParent) return;
			text.classList.add('is-clamped');
			var long = text.scrollHeight > text.clientHeight + 2;
			text.classList.toggle('is-clamped', long);
			text.parentElement.querySelector('[data-prd-more]').hidden = !long;
		});
	}

	if (list) {
		render();
		var width = 0;
		new ResizeObserver(function () {
			if (list.clientWidth !== width) { width = list.clientWidth; clamp(); }
		}).observe(list);
	}

	/* ---------- просмотр фото ---------- */

	var viewer = $('[data-prd-dialog="photo"]');
	var photos = [], current = 0;

	function showPhoto(i) {
		current = (i + photos.length) % photos.length;
		var view = $('[data-prd-view]', viewer);
		view.src = photos[current].src;
		view.alt = photos[current].alt;
		$('[data-prd-counter]', viewer).textContent = (current + 1) + ' из\u00a0' + photos.length;
		$('[data-prd-viewer]', viewer).hidden = photos.length < 2;
	}

	/* ---------- форма отзыва ---------- */

	var dialog = $('[data-prd-dialog="form"]');
	var form = $('[data-prd-reviewform]');
	var done = $('[data-prd-done]');
	var files = [];  // [{ url, name }]

	function openForm() {
		form.hidden = false;
		done.hidden = true;
		dialog.setAttribute('aria-labelledby', 'form-title');
		dialog.showModal();
	}

	function setError(name, message) {
		var box = $('#rv-' + name + '-error');
		box.textContent = message;
		box.hidden = !message;
		if (name !== 'rating') form.elements[name].setAttribute('aria-invalid', String(Boolean(message)));
	}

	function validate() {
		var f = form.elements;
		var empty = !(f.pro.value + f.con.value + f.text.value).trim();
		setError('rating', f.rating.value ? '' : 'Поставьте оценку');
		setError('name', f.name.value.trim() ? '' : 'Напишите имя');
		setError('text', empty ? 'Напишите хотя бы пару слов о шинах' : '');
		var bad = !f.rating.value ? f.rating[0] : !f.name.value.trim() ? f.name : empty ? f.text : null;
		if (bad) bad.focus();
		return !bad;
	}

	function drawPreviews() {
		var box = $('[data-prd-previews]');
		$$('.prd-upload__item', box).forEach(function (el) { el.remove(); });
		var add = $('.prd-upload__add', box);
		files.forEach(function (file, i) {
			var item = document.createElement('div');
			item.className = 'prd-upload__item';
			item.innerHTML = '<img alt=""><button type="button"><svg class="prd-ic" aria-hidden="true"><use href="#ic-close"/></svg></button>';
			$('img', item).src = file.url;
			$('button', item).dataset.prdRemove = i;
			$('button', item).setAttribute('aria-label', 'Убрать фото ' + (i + 1));
			add.before(item);
		});
		add.hidden = files.length >= MAX_PHOTOS;
	}

	/* отправленный отзыв сразу виден автору первым в списке с пометкой «На проверке» */
	function addOwnReview() {
		var f = form.elements;
		var item = $('[data-prd-template]').content.cloneNode(true).firstElementChild;
		$('.prd-review__name', item).textContent = f.name.value.trim();
		var now = new Date();
		$('time', item).dateTime = now.toISOString().slice(0, 10);
		$('time', item).textContent = now.toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' }).replace(' г.', '');
		$('.prd-review__car', item).textContent = f.car.value.trim();
		$('.prd-review__exp', item).textContent = f.experience.value ? 'Опыт: ' + f.experience.value : '';
		$('.prd-stars', item).style.setProperty('--rate', f.rating.value * 20 + '%');
		$('.prd-stars', item).setAttribute('aria-label', 'Оценка ' + f.rating.value + ' из 5');
		[['pro', 'Достоинства: '], ['con', 'Недостатки: '], ['text', '']].forEach(function (pair) {
			var value = f[pair[0]].value.trim();
			if (!value) return;
			var p = document.createElement('p');
			if (pair[1]) p.append(Object.assign(document.createElement('b'), { textContent: pair[1] }));
			p.append(value);
			$('.prd-review__text', item).append(p);
		});
		files.forEach(function (file, i) {
			var b = document.createElement('button');
			b.type = 'button';
			b.className = 'prd-photo';
			b.dataset.prdPhoto = '';
			b.append(Object.assign(new Image(), { src: file.url, alt: 'Фото ' + (i + 1) }));
			$('.prd-review__photos', item).append(b);
		});
		$$('[data-prd-own]').forEach(function (el) { el.remove(); });
		// первый отзыв о товаре: общего списка ещё нет, показываем под приглашением
		(list.offsetParent ? list : $('[data-prd-ownlist]')).prepend(item);
	}

	/* ---------- события ---------- */

	document.addEventListener('click', function (e) {
		var hit = function (attr) { return e.target.closest('[data-prd-' + attr + ']'); };
		var el;

		if ((el = e.target.closest('a[href="#reviews"]'))) {
			e.preventDefault();
			$('#reviews').scrollIntoView({ behavior: scrollMode() });
			$('#reviews-title').focus({ preventScroll: true });
		}
		else if ((el = hit('rating'))) {
			setFilter({ rating: filter.rating === el.dataset.prdRating ? '' : el.dataset.prdRating });
			// в одну колонку список ниже сводки: показываем результат
			var tools = $('[data-prd-tools]');
			if (tools.getBoundingClientRect().top > innerHeight * 0.7) tools.scrollIntoView({ behavior: scrollMode() });
		}
		else if ((el = hit('size'))) setFilter({ size: el.dataset.prdSize });
		else if (hit('withphoto')) setFilter({ photo: !filter.photo });
		else if (hit('reset')) setFilter({ rating: '', size: '', photo: false });
		else if (hit('showmore')) showMore(e.detail === 0);
		else if (hit('collapse')) collapse();
		else if ((el = hit('more'))) {
			var text = $('[data-prd-clamp]', el.parentElement);
			text.dataset.open = '1';
			text.classList.remove('is-clamped');
			el.hidden = true;
		}
		else if ((el = hit('like'))) {
			var on = el.getAttribute('aria-pressed') !== 'true';
			var count = $('[data-prd-like-count]', el);
			press(el, on);
			count.textContent = Number(count.textContent) + (on ? 1 : -1);
		}
		else if ((el = hit('photo'))) {
			photos = $$('img', el.closest('[data-prd-gallery]'));
			showPhoto(photos.indexOf($('img', el)));
			viewer.showModal();
		}
		else if ((el = hit('turn'))) showPhoto(current + Number(el.dataset.prdTurn));
		else if (hit('form')) openForm();
		else if ((el = hit('remove'))) { files.splice(Number(el.dataset.prdRemove), 1); $('[data-prd-fileerror]').hidden = true; drawPreviews(); }
		else if (hit('toown')) {
			dialog.close();
			var own = $('[data-prd-own]');
			if (own) own.scrollIntoView({ behavior: scrollMode(), block: 'center' });
		}
		else if (hit('close')) e.target.closest('dialog').close();
	});

	/* клик мимо окна закрывает его. Нажатие и отпускание — оба снаружи: выделение текста,
	   начатое в поле и законченное за краем окна, форму не закроет. Введённое сохраняется */
	var outside = function (e) {
		if (!e.target.matches('.prd-dialog')) return false;
		var box = e.target.getBoundingClientRect();
		return e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom;
	};
	var pressedOutside = false;
	document.addEventListener('pointerdown', function (e) { pressedOutside = outside(e); });
	document.addEventListener('click', function (e) {
		if (pressedOutside && outside(e)) e.target.close();
		pressedOutside = false;
	});

	/* опыт необязателен: повторное нажатие на выбранный вариант снимает выбор */
	var chosen = null;
	document.addEventListener('pointerdown', function (e) {
		chosen = e.target.matches('[name="experience"]:checked') ? e.target : null;
	});
	document.addEventListener('click', function (e) {
		if (e.target === chosen) e.target.checked = false;
		chosen = null;
	});

	document.addEventListener('change', function (e) {
		if (e.target.matches('[data-prd-sort]')) setFilter({ sort: e.target.value });
		if (e.target.name === 'rating') {
			$('[data-prd-word]').textContent = e.target.dataset.word;
			setError('rating', '');
		}
		if (e.target.matches('[data-prd-files]')) {
			var picked = Array.from(e.target.files);
			var images = picked.filter(function (f) { return f.type.startsWith('image/'); });
			var extra = files.length + images.length > MAX_PHOTOS;
			images.slice(0, MAX_PHOTOS - files.length).forEach(function (f) { files.push({ url: URL.createObjectURL(f), name: f.name }); });
			var error = $('[data-prd-fileerror]');
			error.textContent = extra ? 'Можно добавить не больше 5 фото' : images.length < picked.length ? 'Подойдут только изображения' : '';
			error.hidden = !error.textContent;
			e.target.value = '';
			drawPreviews();
		}
	});

	document.addEventListener('input', function (e) {
		if (e.target.name === 'name') setError('name', '');
		if (/^(pro|con|text)$/.test(e.target.name)) setError('text', '');
	});

	document.addEventListener('submit', function (e) {
		if (!e.target.matches('[data-prd-reviewform]')) return;
		e.preventDefault();
		if (!validate()) return;
		// здесь отправка на сервер; отзыв публикуется после проверки менеджером
		addOwnReview();
		form.reset();
		files = [];
		drawPreviews();
		$('[data-prd-word]').textContent = '';
		$('[data-prd-fileerror]').hidden = true;
		form.hidden = true;
		done.hidden = false;
		done.focus();
	});

	document.addEventListener('keydown', function (e) {
		if (!viewer.open || photos.length < 2) return;
		if (e.key === 'ArrowLeft') showPhoto(current - 1);
		if (e.key === 'ArrowRight') showPhoto(current + 1);
	});
})();
