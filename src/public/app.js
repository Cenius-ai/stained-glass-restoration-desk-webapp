/* Stained Glass Restoration Desk — progressive enhancement for server-rendered
   pages. Three jobs only: the password show/hide toggle, the busy state on a
   pending submit, and the in-page confirmation before a destructive form posts.
   No framework, no build step, no inline handlers. */

(function () {
  "use strict";

  function initPasswordToggles() {
    document.querySelectorAll("[data-password-toggle]").forEach(function (button) {
      const input = document.getElementById(button.getAttribute("aria-controls") || "");
      if (!input) return;
      button.addEventListener("click", function () {
        const isVisible = input.getAttribute("type") === "text";
        input.setAttribute("type", isVisible ? "password" : "text");
        button.setAttribute("aria-pressed", isVisible ? "false" : "true");
        button.textContent = isVisible ? "Show password" : "Hide password";
        input.focus();
      });
    });
  }

  function openConfirm(form, event) {
    event.preventDefault();
    const message = form.getAttribute("data-confirm") || "Are you sure?";
    const confirmLabel = form.getAttribute("data-confirm-label") || "Confirm";

    if (typeof HTMLDialogElement === "undefined") {
      if (confirm(message)) {
        form.setAttribute("data-confirmed", "1");
        form.requestSubmit();
      }
      return;
    }

    const dialog = document.createElement("dialog");
    dialog.className = "confirm-dialog";

    const text = document.createElement("p");
    text.className = "confirm-dialog__text";
    text.textContent = message;

    const actions = document.createElement("div");
    actions.className = "confirm-dialog__actions";

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.className = "btn btn-ghost";
    cancelButton.textContent = "Cancel";

    const confirmButton = document.createElement("button");
    confirmButton.type = "button";
    confirmButton.className = "btn btn-danger";
    confirmButton.textContent = confirmLabel;

    actions.appendChild(cancelButton);
    actions.appendChild(confirmButton);
    dialog.appendChild(text);
    dialog.appendChild(actions);
    document.body.appendChild(dialog);

    function dismiss() {
      if (dialog.open) dialog.close();
      if (dialog.parentNode) dialog.parentNode.removeChild(dialog);
    }

    cancelButton.addEventListener("click", dismiss);
    confirmButton.addEventListener("click", function () {
      dismiss();
      form.setAttribute("data-confirmed", "1");
      form.requestSubmit();
    });
    dialog.addEventListener("cancel", function (dialogEvent) {
      dialogEvent.preventDefault();
      dismiss();
    });

    if (typeof dialog.showModal === "function") dialog.showModal();
    cancelButton.focus();
  }

  function handleSubmit(event) {
    const form = event.currentTarget;
    if (form.hasAttribute("data-confirm") && form.getAttribute("data-confirmed") !== "1") {
      openConfirm(form, event);
      return;
    }
    if (form.getAttribute("data-submitting") === "1") {
      /* Second click while the first request is in flight: keep one record. */
      event.preventDefault();
      return;
    }
    form.setAttribute("data-submitting", "1");

    const button = form.querySelector('button[type="submit"]');
    if (!button) return;
    const busyLabel = button.getAttribute("data-busy-label");
    setTimeout(function () {
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
      if (busyLabel) button.textContent = busyLabel;
    }, 0);
  }

  function initForms() {
    document.querySelectorAll("form").forEach(function (form) {
      form.addEventListener("submit", handleSubmit);
    });
  }

  function start() {
    initPasswordToggles();
    initForms();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
