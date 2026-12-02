const GUEST_SHOPPING_KEY = "ai-fashion-guest-shopping";

let dismissedForPageSession = false;

export function shouldShowWelcomePopup(isAuthenticated) {
  if (isAuthenticated) return false;

  return (
    !dismissedForPageSession &&
    window.sessionStorage.getItem(GUEST_SHOPPING_KEY) !== "true"
  );
}

export function dismissWelcomePopupForPageSession() {
  dismissedForPageSession = true;
}

export function continueAsGuest() {
  window.sessionStorage.setItem(GUEST_SHOPPING_KEY, "true");
}

export function resetWelcomePopupDismissal() {
  dismissedForPageSession = false;
  window.sessionStorage.removeItem(GUEST_SHOPPING_KEY);
}
