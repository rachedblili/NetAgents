/* Terminal-card previews + full-entry popup, shared by the directory and
   ecosystem pages.

   Cards clip their description to a few lines (CSS line-clamp). Where the
   text is actually cut off, a pager-style "--More--(NN%)" prompt appears.
   Clicking it, the card title, or the green window dot opens the entry in a
   larger terminal window inside a native <dialog>. The red and yellow dots,
   the "(END)" prompt, the backdrop, Esc and q all close it. The open entry is
   reflected in the URL hash (#na-001), so entries can be linked directly. */
(function () {
  var cards = Array.prototype.slice.call(document.querySelectorAll(".entry--terminal[id]"));
  if (!cards.length || typeof HTMLDialogElement === "undefined") return;

  /* ---- Preview: show --More-- only where the description is clipped ---- */
  function updateMore(card) {
    var desc = card.querySelector(".desc");
    var more = card.querySelector(".term-more");
    if (!desc || !more || !desc.clientHeight) return;
    var clipped = desc.scrollHeight - desc.clientHeight > 2;
    more.hidden = !clipped;
    if (clipped) {
      var pct = Math.round((desc.clientHeight / desc.scrollHeight) * 100);
      more.textContent = "--More--(" + pct + "%)";
    }
  }

  if ("ResizeObserver" in window) {
    var ro = new ResizeObserver(function (items) {
      items.forEach(function (it) { updateMore(it.target.closest(".entry--terminal")); });
    });
    cards.forEach(function (card) {
      var desc = card.querySelector(".desc");
      if (desc) ro.observe(desc);
    });
  } else {
    cards.forEach(updateMore);
    window.addEventListener("resize", function () { cards.forEach(updateMore); });
  }

  /* ---- Popup ---- */
  var dialog = document.createElement("dialog");
  dialog.className = "term-dialog";
  document.body.appendChild(dialog);

  var lastTrigger = null;
  var basePath = location.pathname + location.search;

  function buildWindow(card) {
    var win = card.cloneNode(true);
    win.removeAttribute("id");
    win.removeAttribute("hidden");
    win.classList.add("term-window");
    win.setAttribute("role", "document");

    var dots = win.querySelector(".term-dots");
    dots.innerHTML =
      '<button type="button" class="term-dot" data-close aria-label="Close" title="Close"></button>' +
      '<button type="button" class="term-dot" data-close aria-label="Close" title="Close"></button>' +
      '<span class="term-dot" aria-hidden="true"></span>';

    var more = win.querySelector(".term-more");
    if (more) more.remove();

    var title = win.querySelector("h3");
    if (title) {
      title.id = "term-dialog-title";
      dialog.setAttribute("aria-labelledby", "term-dialog-title");
    }

    var body = win.querySelector(".term-body");
    var cmd = document.createElement("p");
    cmd.className = "term-cmd";
    cmd.setAttribute("aria-hidden", "true");
    cmd.innerHTML = '<span class="term-ps1">$</span> cat ' + card.id + ".md";
    body.insertBefore(cmd, body.firstChild);

    var end = document.createElement("button");
    end.type = "button";
    end.className = "term-end";
    end.setAttribute("data-close", "");
    end.innerHTML = '<span class="term-rev">(END)</span> <span class="term-end-hint">close</span>';
    body.appendChild(end);

    return win;
  }

  function open(card, trigger) {
    lastTrigger = trigger || null;
    dialog.innerHTML = "";
    dialog.appendChild(buildWindow(card));
    if (!dialog.open) dialog.showModal();
    var body = dialog.querySelector(".term-body");
    if (body) body.scrollTop = 0;
    var end = dialog.querySelector(".term-end");
    if (end) end.focus({ preventScroll: true });
    if (location.hash !== "#" + card.id) history.replaceState(null, "", "#" + card.id);
  }

  function close() {
    if (dialog.open) dialog.close();
  }

  dialog.addEventListener("close", function () {
    if (location.hash) history.replaceState(null, "", basePath);
    if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus({ preventScroll: true });
    lastTrigger = null;
  });

  dialog.addEventListener("click", function (e) {
    if (e.target === dialog || e.target.closest("[data-close]")) close();
  });

  document.addEventListener("keydown", function (e) {
    if (dialog.open && (e.key === "q" || e.key === "Q") && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      close();
    }
  });

  cards.forEach(function (card) {
    card.addEventListener("click", function (e) {
      var trigger = e.target.closest(".term-max, .term-more, h3");
      if (!trigger || !card.contains(trigger)) return;
      if (window.getSelection && String(window.getSelection()).length && trigger.tagName === "H3") return;
      open(card, trigger.tagName === "H3" ? card.querySelector(".term-max") : trigger);
    });
  });

  function openFromHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    var card = document.getElementById(id);
    if (card && card.classList.contains("entry--terminal")) open(card, card.querySelector(".term-max"));
  }

  window.addEventListener("hashchange", openFromHash);
  openFromHash();
})();
