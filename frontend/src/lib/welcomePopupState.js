const GUEST_SHOPPING_KEY = "ai-fashion-guest-shopping";

export function shouldShowWelcomePopup(isAuthenticated) {
  if (isAuthenticated) return false;
  return window.sessionStorage.getItem(GUEST_SHOPPING_KEY) !== "true";
}

export function continueAsGuest() {
  window.sessionStorage.setItem(GUEST_SHOPPING_KEY, "true");
}

export function resetWelcomePopupDismissal() {
  window.sessionStorage.removeItem(GUEST_SHOPPING_KEY);
}
