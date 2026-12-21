// Tiny toast helper: any page can pop a message in the corner with
// showToast("..."). The <Toasts /> component in the root layout listens
// for the event and renders it, so toasts survive page navigation.
export type ToastType = "ok" | "bad";

export function showToast(message: string, type: ToastType = "ok") {
  window.dispatchEvent(
    new CustomEvent("agrimart:toast", { detail: { message, type } })
  );
}
