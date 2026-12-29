/* Письмо с просьбой об отзыве: письма внутри страницы показываются целиком, без своей прокрутки. */
(function () {
	'use strict';

	function setup(frame) {
		var doc = frame.contentDocument;
		if (!doc || !doc.body || frame.dataset.ready === doc.URL || doc.URL === 'about:blank') return;
		frame.dataset.ready = doc.URL;

		function fit() {
			var border = frame.offsetHeight - frame.clientHeight;
			if (frame.clientWidth) frame.style.height = doc.body.offsetHeight + border + 'px';
		}
		/* высота письма меняется и от его содержимого, и от ширины рамки */
		var watcher = new ResizeObserver(fit);
		watcher.observe(frame);
		watcher.observe(doc.body);
		fit();

		/* вместо ссылок на отзывы и отписку в письме стоят заглушки (# и {{unsubscribe_url}}): перехода по ним нет */
		doc.addEventListener('click', function (e) {
			var link = e.target.closest('a');
			if (link && /^(#|\{\{)/.test(link.getAttribute('href'))) e.preventDefault();
		});
	}

	document.querySelectorAll('[data-rem-frame]').forEach(function (frame) {
		frame.addEventListener('load', function () { setup(frame); });
		if (frame.contentDocument && frame.contentDocument.readyState === 'complete') setup(frame);
	});
})();
