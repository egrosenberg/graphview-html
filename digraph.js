/**
 *
 * @param {HTMLElement} element
 */
function dragElement(element) {
  var pos1 = 0,
    pos2 = 0,
    pos3 = 0,
    pos4 = 0;

  element.onmousedown = dragMouseDown;

  function dragMouseDown(e) {
    e.preventDefault();
    // get the mouse cursor position at startup:
    pos3 = e.clientX;
    pos4 = e.clientY;
    document.onmouseup = closeDragElement;
    // call a function whenever the cursor moves:
    document.onmousemove = elementDrag;
  }

  function elementDrag(e) {
    e.preventDefault();
    // calculate the new cursor position:
    pos1 = e.clientX - pos3;
    pos2 = pos4 - e.clientY;
    pos3 = e.clientX;
    pos4 = e.clientY;
    // set the element's new position:
    const coY = Number(element.style.getPropertyValue("--g-offset-y"));
    const coX = Number(element.style.getPropertyValue("--g-offset-x"));
    element.style.setProperty("--g-offset-y", pos2 / 100 + coY);
    element.style.setProperty("--g-offset-x", pos1 / 100 + coX);
  }

  function closeDragElement() {
    // stop moving when mouse button is released:
    document.onmouseup = null;
    document.onmousemove = null;
  }
}

/**
 *
 * @param {HTMLElement} element
 */
function scrollZoomElement(element) {
  element.addEventListener("wheel", (event) => {
    const currentScale = Number(
      (element.style.getPropertyValue("--g-scale") || "100px").slice(0, -2),
    );
    const delta = event.deltaY * -0.05;
    element.style.setProperty(
      "--g-scale",
      Math.max(5, currentScale + delta) + "px",
    );
  });
}

dragElement(document.body);
scrollZoomElement(document.body);
