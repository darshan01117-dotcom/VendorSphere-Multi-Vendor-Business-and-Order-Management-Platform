// Topics 4 & 5: DOM Manipulation + Event Listeners
const headingEl = document.querySelector("#greeting-heading");
const statusEl = document.querySelector("#status-message");
const countEl = document.querySelector("#click-count");
const updateBtn = document.querySelector("#update-btn");
const resetBtn = document.querySelector("#reset-btn");

let clickCount = 0;

updateBtn.addEventListener("click", () => {
  clickCount += 1;
  headingEl.textContent = "DOM Updated Successfully!";
  statusEl.textContent =
    "JavaScript intercepted the click event and modified the webpage dynamically.";
  statusEl.classList.add("highlighted");
  countEl.textContent = String(clickCount);
});

resetBtn.addEventListener("click", () => {
  clickCount = 0;
  headingEl.textContent = "Welcome, Full Stack Learner!";
  statusEl.textContent =
    "Click the button below to modify this paragraph using JavaScript DOM manipulation.";
  statusEl.classList.remove("highlighted");
  countEl.textContent = "0";
});
