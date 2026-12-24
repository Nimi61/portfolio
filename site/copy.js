const button = document.getElementById("copy");
const copied = document.getElementById("copied");
button.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(button.dataset.email);
    copied.textContent = "Copied";
  } catch {
    copied.textContent = "Could not copy. Press and hold the address instead.";
  }
});
